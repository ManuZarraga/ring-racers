import type { CompetitionView } from '@ring-racers/shared';
import { roundsPerCup } from '@ring-racers/shared';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { readAwardState } from '../emblematic/award-view.js';
import { hasEmblematicSchema, listCircuitSettings } from '../emblematic/catalog.js';
import { rotation } from './catalog.js';
import { calendarState, gameCupTracks, toGameCup } from './cup-calendar.js';
import { buildCupView, cupViewInclude } from './cup-view.js';
import { hasRaceTieSchema } from './race-ties-schema.js';

export async function getCompetition(database: PrismaClient): Promise<CompetitionView> {
  return database.$transaction(async (database) => {
    const [raceTiesEnabled, emblematicAdminEnabled] = await Promise.all([
      hasRaceTieSchema(database),
      hasEmblematicSchema(database),
    ]);
    const [driverRows, teams, tracks, gameCupRows, cupRows, recordedAwards] = await Promise.all([
      database.driver.findMany({ orderBy: { name: 'asc' }, include: { lineup: true } }),
      database.team.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, logoPath: true, active: true },
      }),
      database.track.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, imagePath: true, mapId: true, isEmblematic: true },
      }),
      database.gameCup.findMany({ orderBy: { name: 'asc' }, include: gameCupTracks }),
      database.cup.findMany({
        orderBy: { number: 'desc' },
        include: cupViewInclude(raceTiesEnabled),
      }),
      emblematicAdminEnabled
        ? []
        : database.historicalAward.findMany({
            include: { awardType: { include: { track: true } } },
          }),
    ]);
    const emblematicTracks = await listCircuitSettings(database, emblematicAdminEnabled);
    const drivers = driverRows.map(
      ({ id, name, active, lineup, iconPath, portraitPath, rankingIconPath, minimapIconPath }) => ({
        id,
        name,
        active,
        teamId: lineup?.teamId ?? null,
        iconPath,
        portraitPath,
        rankingIconPath,
        minimapIconPath,
      }),
    );
    const driverNames = new Map(drivers.map(({ id, name }) => [id, name]));
    const teamNames = new Map(teams.map(({ id, name }) => [id, name]));
    const gameCups = gameCupRows.map(toGameCup);
    const cups = cupRows.map((row) => {
      const view = buildCupView(
        row,
        (id) => driverNames.get(id) ?? id,
        (id) => teamNames.get(id) ?? id,
      );
      if (view.status === 'PENDING' && !view.archive)
        view.calendarState = calendarState(view.rounds, gameCups);
      return view;
    });
    const emblematic = new Set(
      tracks.filter((track) => track.isEmblematic).map((track) => track.id),
    );
    const awards: CompetitionView['awards'] = recordedAwards.flatMap(
      ({ id, driverId, awardType, cupId }) =>
        driverId && awardType.track ? [{ id, driverId, trackId: awardType.track.id, cupId }] : [],
    );
    for (const cup of cups) {
      if (emblematicAdminEnabled) break;
      if (cup.archive) continue;
      for (const round of cup.rounds) {
        const awardedRaces = new Set<number>();
        for (const winner of round.winners) {
          if (winner.trackId && emblematic.has(winner.trackId)) {
            const key = `${cup.id}:${round.number}:${winner.number}`;
            awards.push({
              id: awardedRaces.has(winner.number) ? `${key}:${winner.driverId}` : key,
              driverId: winner.driverId,
              trackId: winner.trackId,
              cupId: cup.id,
            });
            awardedRaces.add(winner.number);
          }
        }
      }
    }
    if (emblematicAdminEnabled) {
      const configured = await readAwardState(database);
      awards.push(
        ...configured.awards.flatMap(
          ({ id, driverId, trackId, cupId, teamId, raceId, origin, voided }) =>
            voided ? [] : [{ id, driverId, trackId, cupId, teamId, raceId, origin }],
        ),
      );
    }
    const number = (cups[0]?.number ?? 0) + 1;
    const index = (number - 1) % rotation.length;
    const gameCupIds = gameCups
      .filter(
        (cup) => cup.rotationOrder && Math.floor((cup.rotationOrder - 1) / roundsPerCup) === index,
      )
      .sort((first, second) => (first.rotationOrder ?? 0) - (second.rotationOrder ?? 0))
      .map((cup) => cup.id);
    return {
      drivers,
      teams,
      tracks: tracks.map((track) => ({
        ...track,
        isEmblematic: emblematicTracks.some((setting) => setting.id === track.id && setting.active),
      })),
      emblematicTracks,
      emblematicAdminEnabled,
      gameCups,
      cups,
      awards,
      raceTiesEnabled,
      nextCup: { number, gameCupIds },
    };
  });
}
