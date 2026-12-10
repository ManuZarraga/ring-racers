import type { CupInput } from '@ring-racers/shared';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { buildCupView, cupViewInclude } from './cup-view.js';
import { CompetitionError, verify } from './errors.js';
import { hasPodiumTie } from './standings.js';

function unique(ids: string[]) {
  return [...new Set(ids)];
}

async function checkSchedule(tx: Prisma.TransactionClient, input: CupInput) {
  const teamIds = input.teams.map((team) => team.teamId);
  const driverIds = input.teams.flatMap((team) => team.driverIds);
  const gameCupIds = unique(input.rounds.map((round) => round.gameCupId));
  const trackIds = unique(input.rounds.flatMap((round) => round.trackIds));
  verify(unique(teamIds).length === teamIds.length, 'Hay escuderías repetidas.');
  verify(
    unique(driverIds).length === driverIds.length,
    'Un piloto sólo puede representar una escudería por Copa.',
  );
  const [teams, drivers, gameCups, tracks] = await Promise.all([
    tx.team.count({ where: { id: { in: teamIds }, active: true } }),
    tx.driver.count({ where: { id: { in: driverIds }, active: true } }),
    tx.gameCup.findMany({ where: { id: { in: gameCupIds } } }),
    tx.track.count({ where: { id: { in: trackIds } } }),
  ]);
  verify(
    teams === teamIds.length &&
      drivers === driverIds.length &&
      gameCups.length === gameCupIds.length &&
      tracks === trackIds.length,
    'La configuración incluye participantes inactivos o elementos inexistentes.',
  );
  return new Map(gameCups.map(({ id, name }) => [id, name]));
}

export async function saveCup(database: PrismaClient, input: CupInput, id?: string) {
  return database.$transaction(async (tx) => {
    const gameCupNames = await checkSchedule(tx, input);
    let cupId: string;
    let number: number;
    if (id) {
      const old = await tx.cup.findUnique({ where: { id } });
      verify(old, 'Copa inexistente.', 404);
      verify(
        old.status === 'PENDING' && old.standingsSource === 'RESULTS',
        'Sólo se puede configurar una Copa pendiente.',
        409,
      );
      await tx.race.deleteMany({ where: { cupId: id } });
      await tx.round.deleteMany({ where: { cupId: id } });
      await tx.cupEntry.deleteMany({ where: { cupId: id } });
      await tx.cupTeam.deleteMany({ where: { cupId: id } });
      await tx.cup.update({ where: { id }, data: { name: input.name } });
      cupId = id;
      number = old.number;
    } else {
      const scoring = await tx.scoringSystem.findUniqueOrThrow({
        where: { code: 'ring-racers-v1' },
      });
      const latest = await tx.cup.aggregate({ _max: { number: true } });
      const cup = await tx.cup.create({
        data: {
          name: input.name,
          number: (latest._max.number ?? 0) + 1,
          scoringSystemId: scoring.id,
        },
      });
      cupId = cup.id;
      number = cup.number;
    }
    await tx.cupTeam.createMany({ data: input.teams.map(({ teamId }) => ({ cupId, teamId })) });
    await tx.cupEntry.createMany({
      data: input.teams.flatMap(({ teamId, driverIds }) =>
        driverIds.map((driverId) => ({ cupId, teamId, driverId })),
      ),
    });
    await tx.round.createMany({
      data: input.rounds.map(({ gameCupId }, index) => ({
        cupId,
        number: index + 1,
        gameCupId,
        name: gameCupNames.get(gameCupId)!,
      })),
    });
    const races = input.rounds.flatMap(({ trackIds }, index) =>
      trackIds.map((trackId, race) => ({
        cupId,
        roundNumber: index + 1,
        number: race + 1,
        trackId,
      })),
    );
    if (races.length) await tx.race.createMany({ data: races });
    return { id: cupId, number };
  });
}

export async function startCup(database: PrismaClient, id: string) {
  return database.$transaction(async (tx) => {
    const cup = await tx.cup.findUnique({
      where: { id },
      include: { rounds: { include: { _count: { select: { races: true } } } } },
    });
    verify(cup, 'Copa inexistente.', 404);
    verify(cup.status === 'PENDING', 'La Copa ya se inició o se finalizó.', 409);
    verify(
      cup.rounds.length && cup.rounds.every((round) => round._count.races > 0),
      'Configura al menos una carrera en cada ronda antes de iniciar.',
      409,
    );
    verify(
      await tx.cupEntry.count({ where: { cupId: id } }),
      'Selecciona al menos un piloto.',
      409,
    );
    verify(
      !(await tx.cup.count({ where: { status: 'IN_PROGRESS' } })),
      'Ya hay una Copa en curso.',
      409,
    );
    await tx.cup.update({ where: { id }, data: { status: 'IN_PROGRESS', startedAt: new Date() } });
    return { id };
  });
}

export async function finishCup(database: PrismaClient, id: string, confirmTies: boolean) {
  return database.$transaction(async (tx) => {
    const cup = await tx.cup.findUnique({ where: { id }, include: cupViewInclude });
    verify(cup, 'Copa inexistente.', 404);
    verify(cup.status === 'IN_PROGRESS', 'La Copa debe estar en curso.', 409);
    const view = buildCupView(
      cup,
      (id) => id,
      (id) => id,
    );
    verify(
      view.rounds.length > 0 && view.rounds.every(({ completed }) => completed),
      'Hay carreras pendientes de resultado.',
      409,
    );
    const { drivers, teams } = view.standings;
    if (!confirmTies && (hasPodiumTie(drivers) || hasPodiumTie(teams))) {
      throw new CompetitionError(
        409,
        'Hay empates en puestos de podio. Confirma el cierre conservando los empates.',
        'PODIUM_TIE',
      );
    }
    await tx.cup.update({ where: { id }, data: { status: 'FINISHED', finishedAt: new Date() } });
    return { id };
  });
}
