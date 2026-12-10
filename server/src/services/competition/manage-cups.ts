import type { CupInput } from '@ring-racers/shared';
import { driversPerCup, driversPerTeam, teamsPerCup } from '@ring-racers/shared';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import {
  calendarRounds,
  checkPendingCalendar,
  resolveCalendar,
  verifySavedCalendar,
  writeCalendar,
} from './cup-calendar.js';
import { buildCupView, cupViewInclude } from './cup-view.js';
import { CompetitionError, verify } from './errors.js';
import { hasRaceTieSchema } from './race-ties-schema.js';
import { hasPodiumTie } from './standings.js';

function unique(ids: string[]) {
  return [...new Set(ids)];
}

async function checkLineups(
  tx: Prisma.TransactionClient,
  entries: CupInput['teams'],
  status = 400,
) {
  const teamIds = entries.map((entry) => entry.teamId);
  const driverIds = entries.flatMap((entry) => entry.driverIds);
  verify(
    teamIds.length === teamsPerCup && unique(teamIds).length === teamsPerCup,
    'La Copa requiere siete escuderías distintas.',
    status,
  );
  verify(
    unique(driverIds).length === driversPerCup &&
      entries.every((entry) => entry.driverIds.length === driversPerTeam),
    'Cada escudería debe inscribir a dos pilotos activos distintos.',
    status,
  );
  const teams = await tx.team.findMany({
    where: { id: { in: teamIds }, active: true },
    include: { lineup: { where: { driver: { active: true } } } },
  });
  for (const entry of entries) {
    const team = teams.find(({ id }) => id === entry.teamId);
    verify(
      team?.lineup.length === driversPerTeam &&
        team.lineup.every(({ driverId }) => entry.driverIds.includes(driverId)),
      'Las inscripciones deben coincidir con las alineaciones vigentes de las escuderías activas. Revisá y guardá los participantes.',
      status,
    );
  }
}

export async function saveCup(database: PrismaClient, input: CupInput, id?: string) {
  return database.$transaction(async (tx) => {
    const saved = id ? await checkPendingCalendar(tx, id) : undefined;
    await checkLineups(tx, input.teams);
    const schedule = await resolveCalendar(tx, input.rounds);
    let cupId: string;
    let number: number;
    if (saved) {
      cupId = saved.id;
      number = saved.number;
      verify(
        !saved.rounds.some(({ races }) => races.length) ||
          (await verifySavedCalendar(tx, saved.rounds)) === 'READY',
        'El calendario guardado requiere una regeneración antes de guardar los cambios.',
        409,
      );
      await tx.cupEntry.deleteMany({ where: { cupId } });
      await tx.cupTeam.deleteMany({ where: { cupId } });
      await tx.cup.update({ where: { id: cupId }, data: { name: input.name } });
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
    await writeCalendar(tx, cupId, schedule, saved?.rounds ?? []);
    return { id: cupId, number };
  });
}

export async function startCup(database: PrismaClient, id: string) {
  return database.$transaction(async (tx) => {
    const cup = await tx.cup.findUnique({
      where: { id },
      include: {
        ...calendarRounds,
        teams: { include: { drivers: { select: { driverId: true } } } },
      },
    });
    verify(cup, 'Copa inexistente.', 404);
    verify(
      cup.status === 'PENDING' && cup.standingsSource === 'RESULTS',
      'La Copa debe estar pendiente y ser editable.',
      409,
    );
    verify(
      (await verifySavedCalendar(tx, cup.rounds)) === 'READY',
      'El calendario guardado difiere del catálogo. Revisá la configuración de las Cups.',
      409,
    );
    await checkLineups(
      tx,
      cup.teams.map(({ teamId, drivers }) => ({
        teamId,
        driverIds: drivers.map(({ driverId }) => driverId),
      })),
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
    const cup = await tx.cup.findUnique({
      where: { id },
      include: cupViewInclude(await hasRaceTieSchema(tx)),
    });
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
