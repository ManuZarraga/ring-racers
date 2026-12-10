import type { CupView, RaceView, Standings, Winner } from '@ring-racers/shared';
import type { Prisma } from '../../generated/prisma/client.js';
import { rankByPoints } from './standings.js';

export const cupViewInclude = {
  scoringSystem: { include: { positions: { orderBy: { position: 'asc' } } } },
  teams: {
    include: { drivers: { include: { standing: true } }, standing: true, doubleFinish: true },
  },
  rounds: {
    orderBy: { number: 'asc' },
    include: {
      roundScores: true,
      recordedWinners: { orderBy: { raceNumber: 'asc' } },
      races: { orderBy: { number: 'asc' }, include: { results: { orderBy: { position: 'asc' } } } },
    },
  },
} satisfies Prisma.CupInclude;

type CupRecord = Prisma.CupGetPayload<{ include: typeof cupViewInclude }>;

export function buildCupView(
  cup: CupRecord,
  driverName: (id: string) => string,
  teamName: (id: string) => string,
): CupView {
  const archive = cup.standingsSource === 'OFFICIAL_ARCHIVE';
  const entries = cup.teams.flatMap((team) =>
    team.drivers.map(({ driverId, teamId }) => ({ driverId, teamId })),
  );
  const teamsByDriver = new Map(entries.map(({ driverId, teamId }) => [driverId, teamId]));
  const totals = new Map(entries.map(({ driverId }) => [driverId, 0]));
  function standings(): Standings {
    const drivers = rankByPoints(
      entries.map(({ driverId, teamId }) => ({
        id: driverId,
        teamId,
        points: totals.get(driverId) ?? 0,
      })),
      driverName,
    );
    const teamTotals = new Map(cup.teams.map(({ teamId }) => [teamId, 0]));
    for (const row of drivers)
      teamTotals.set(row.teamId, (teamTotals.get(row.teamId) ?? 0) + row.points);
    return {
      drivers,
      teams: rankByPoints(
        [...teamTotals].map(([id, points]) => ({ id, points })),
        teamName,
      ),
    };
  }

  const cuts: CupView['cuts'] = [];
  const driverWins: Record<string, number> = {};
  const driverRacePodiums: Record<string, number> = {};
  const teamWins: Record<string, number> = {};
  const doubles: Record<string, number> = {};
  let completedRaces = 0;
  let totalRaces = 0;
  let previousRoundsComplete = true;
  const rounds = cup.rounds.map((round) => {
    const winners = new Map<number, Winner>();
    const scores = new Map<string, number>();
    for (const winner of round.recordedWinners) {
      const teamId = teamsByDriver.get(winner.driverId);
      if (teamId)
        winners.set(winner.raceNumber, {
          number: winner.raceNumber,
          driverId: winner.driverId,
          teamId,
          trackId: winner.trackId,
        });
    }
    const races: RaceView[] = round.races.map((race) => {
      totalRaces++;
      if (race.results.length) {
        completedRaces++;
        for (const result of race.results) {
          if (!archive) {
            scores.set(result.driverId, (scores.get(result.driverId) ?? 0) + result.points);
            totals.set(result.driverId, (totals.get(result.driverId) ?? 0) + result.points);
          }
          if (result.position <= 3)
            driverRacePodiums[result.driverId] = (driverRacePodiums[result.driverId] ?? 0) + 1;
        }
        const first = race.results.find((result) => result.position === 1);
        const second = race.results.find((result) => result.position === 2);
        if (first) {
          winners.set(race.number, {
            number: race.number,
            driverId: first.driverId,
            teamId: first.teamId,
            trackId: race.trackId,
          });
          if (!archive && second?.teamId === first.teamId)
            doubles[first.teamId] = (doubles[first.teamId] ?? 0) + 1;
        }
        if (!archive) cuts.push({ round: round.number, race: race.number, ...standings() });
      }
      return {
        id: race.id,
        number: race.number,
        trackId: race.trackId,
        results: race.results.map(({ driverId, points, position }) => ({
          driverId,
          points,
          position,
        })),
      };
    });
    for (const row of round.roundScores) {
      if (!archive) continue;
      scores.set(row.driverId, row.points);
      totals.set(row.driverId, (totals.get(row.driverId) ?? 0) + row.points);
    }
    for (const { driverId, teamId } of winners.values()) {
      driverWins[driverId] = (driverWins[driverId] ?? 0) + 1;
      teamWins[teamId] = (teamWins[teamId] ?? 0) + 1;
    }
    const completed =
      archive || (races.length > 0 && races.every((race) => race.results.length > 0));
    previousRoundsComplete &&= completed;
    if (archive || scores.size > 0) {
      cuts.push({
        round: round.number,
        race: null,
        partial: !previousRoundsComplete,
        ...standings(),
      });
    }
    return {
      number: round.number,
      name: round.name,
      gameCupId: round.gameCupId,
      races,
      winners: [...winners.values()].sort((first, second) => first.number - second.number),
      scores: [...scores].map(([driverId, points]) => ({ driverId, points })),
      completed,
    };
  });

  let final = standings();
  if (archive) {
    const officialDrivers = cup.teams.flatMap(({ drivers }) =>
      drivers.flatMap(({ standing, driverId, teamId }) =>
        standing ? [{ id: driverId, teamId, points: standing.points }] : [],
      ),
    );
    const officialTeams = cup.teams.flatMap(({ standing, teamId, doubleFinish }) => {
      if (doubleFinish) doubles[teamId] = doubleFinish.quantity;
      return standing ? [{ id: teamId, points: standing.points }] : [];
    });
    final = {
      drivers: rankByPoints(officialDrivers, driverName),
      teams: rankByPoints(officialTeams, teamName),
    };
    const lastCut = cuts.at(-1);
    if (lastCut) Object.assign(lastCut, final);
  }
  const pointScale = cup.scoringSystem.positions;
  return {
    id: cup.id,
    number: cup.number,
    name: cup.name,
    status: cup.status,
    archive,
    entries,
    rounds,
    standings: final,
    cuts,
    points: Array.from(
      { length: pointScale.at(-1)?.position ?? 0 },
      (_, index) => pointScale.find((row) => row.position === index + 1)?.points ?? 0,
    ),
    stats: { driverWins, driverRacePodiums, teamWins, doubles, completedRaces, totalRaces },
  };
}
