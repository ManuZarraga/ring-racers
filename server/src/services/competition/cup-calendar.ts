import { roundsPerCup } from '@ring-racers/shared';
import type { CalendarState, CupInput, GameCup } from '@ring-racers/shared';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { backUpSqlite } from '../sqlite-backup.js';
import { verify } from './errors.js';

export const gameCupTracks = {
  tracks: { orderBy: { position: 'asc' } },
} satisfies Prisma.GameCupInclude;

export const calendarRounds = {
  rounds: { orderBy: { number: 'asc' }, include: { races: { orderBy: { number: 'asc' } } } },
} satisfies Prisma.CupInclude;

type ConfiguredRound = {
  number: number;
  gameCupId: string | null;
  races: { number: number; trackId: string }[];
};
type CalendarCup = Prisma.GameCupGetPayload<{ include: typeof gameCupTracks }>;

export function toGameCup({ tracks, ...cup }: CalendarCup) {
  return {
    ...cup,
    trackIds: tracks.every(({ position, trackId }, index) => position === index + 1 && trackId)
      ? tracks.map(({ trackId }) => trackId)
      : [],
  };
}

async function getCalendarCups(tx: Prisma.TransactionClient, ids: Iterable<string>) {
  const cups = await tx.gameCup.findMany({
    where: { id: { in: [...ids] } },
    include: gameCupTracks,
  });
  return cups.map(toGameCup);
}

function matchesRound(round: ConfiguredRound | undefined, cup: GameCup) {
  return (
    round?.gameCupId === cup.id &&
    round.races.length === cup.trackIds.length &&
    round.races.every(
      ({ number, trackId }, index) => number === index + 1 && trackId === cup.trackIds[index],
    )
  );
}

export function calendarState(rounds: ConfiguredRound[], catalog: GameCup[]): CalendarState {
  if (rounds.length !== roundsPerCup || rounds.some(({ number }, index) => number !== index + 1))
    return 'UNAVAILABLE';
  const cups = rounds.map(({ gameCupId }) => catalog.find(({ id }) => id === gameCupId));
  if (cups.some((cup) => !cup?.trackIds.length)) return 'UNAVAILABLE';
  return cups.every((cup, index) => cup && matchesRound(rounds[index], cup)) ? 'READY' : 'OUTDATED';
}

export async function verifySavedCalendar(tx: Prisma.TransactionClient, rounds: ConfiguredRound[]) {
  return calendarState(
    rounds,
    await getCalendarCups(
      tx,
      rounds.flatMap(({ gameCupId }) => (gameCupId ? [gameCupId] : [])),
    ),
  );
}

export async function resolveCalendar(tx: Prisma.TransactionClient, rounds: CupInput['rounds']) {
  const catalog = await getCalendarCups(tx, new Set(rounds.map(({ gameCupId }) => gameCupId)));
  verify(rounds.length === roundsPerCup, 'Configurá las cinco Cups del calendario.');
  return rounds.map(({ gameCupId }) => {
    const cup = catalog.find(({ id }) => id === gameCupId);
    verify(cup, 'La configuración incluye una Cup inexistente.');
    verify(
      cup.trackIds.length,
      `El catálogo de ${cup.name} no tiene un calendario de carreras válido.`,
      409,
    );
    return cup;
  });
}

export async function writeCalendar(
  tx: Prisma.TransactionClient,
  cupId: string,
  cups: GameCup[],
  previous: ConfiguredRound[],
) {
  for (const prior of previous.filter(({ number }) => number > cups.length)) {
    await tx.race.deleteMany({ where: { cupId, roundNumber: prior.number } });
    await tx.round.delete({ where: { cupId_number: { cupId, number: prior.number } } });
  }
  for (const [index, cup] of cups.entries()) {
    const number = index + 1;
    const prior = previous.find((round) => round.number === number);
    if (matchesRound(prior, cup)) continue;
    if (prior?.gameCupId !== cup.id) {
      const data = { name: cup.name, gameCupId: cup.id };
      await tx.round.upsert({
        where: { cupId_number: { cupId, number } },
        create: { cupId, number, ...data },
        update: data,
      });
    }
    if (prior?.races.length) await tx.race.deleteMany({ where: { cupId, roundNumber: number } });
    await tx.race.createMany({
      data: cup.trackIds.map((trackId, slot) => ({
        cupId,
        roundNumber: number,
        number: slot + 1,
        trackId,
      })),
    });
  }
}

export async function checkPendingCalendar(tx: Prisma.TransactionClient, id: string) {
  const cup = await tx.cup.findUnique({ where: { id }, include: calendarRounds });
  verify(cup, 'Copa inexistente.', 404);
  verify(
    cup.status === 'PENDING' && cup.standingsSource === 'RESULTS',
    'Sólo se puede configurar una Copa pendiente.',
    409,
  );
  verify(
    !(await tx.result.count({ where: { cupId: id } })),
    'La Copa tiene resultados registrados. Se conserva su calendario.',
    409,
  );
  return cup;
}

export async function regenerateCupCalendar(
  database: PrismaClient,
  id: string,
  rounds: CupInput['rounds'],
  backupDirectory?: string,
) {
  const cup = await checkPendingCalendar(database, id);
  await resolveCalendar(database, rounds);
  await backUpSqlite(database, `before-regenerate-calendar-cup-${cup.number}`, backupDirectory);
  return database.$transaction(async (tx) => {
    const saved = await checkPendingCalendar(tx, id);
    const schedule = await resolveCalendar(tx, rounds);
    await writeCalendar(tx, id, schedule, saved.rounds);
    return { id };
  });
}

async function findEmptyCalendars(database: Prisma.TransactionClient) {
  const cups = await database.cup.findMany({
    where: {
      status: 'PENDING',
      standingsSource: 'RESULTS',
      rounds: { none: { races: { some: {} } } },
    },
    include: calendarRounds,
  });
  const ids = new Set(
    cups.flatMap(({ rounds }) => rounds.flatMap(({ gameCupId }) => (gameCupId ? [gameCupId] : []))),
  );
  const catalog = await getCalendarCups(database, ids);
  return cups.filter(({ rounds }) => calendarState(rounds, catalog) === 'OUTDATED');
}

export async function repairEmptyPendingCalendars(
  database: PrismaClient,
  backupDirectory?: string,
) {
  const pending = await findEmptyCalendars(database);
  if (!pending.length) return [];
  await backUpSqlite(database, 'before-repair-empty-calendars', backupDirectory);
  const pendingIds = new Set(pending.map(({ id }) => id));
  return database.$transaction(async (tx) => {
    const editable = (await findEmptyCalendars(tx)).filter(({ id }) => pendingIds.has(id));
    for (const { id, rounds } of editable) {
      const cups = await resolveCalendar(
        tx,
        rounds.map(({ gameCupId }) => ({ gameCupId: gameCupId ?? '' })),
      );
      await writeCalendar(tx, id, cups, rounds);
    }
    return editable.map(({ number }) => number);
  });
}
