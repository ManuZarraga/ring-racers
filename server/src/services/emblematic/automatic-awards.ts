import { driversPerCup } from '@ring-racers/shared';
import type { Prisma } from '../../generated/prisma/client.js';

export async function eligibleWinners(db: Prisma.TransactionClient, where: Prisma.RaceWhereInput) {
  const races = await db.race.findMany({
    where,
    orderBy: [{ round: { cup: { number: 'asc' } } }, { roundNumber: 'asc' }, { number: 'asc' }],
    select: {
      id: true,
      cupId: true,
      roundNumber: true,
      number: true,
      _count: { select: { results: true } },
      results: {
        where: { position: 1 },
        orderBy: { driverId: 'asc' },
        select: { driverId: true, teamId: true },
      },
    },
  });
  return races
    .filter((race) => race._count.results === driversPerCup)
    .flatMap((race) =>
      race.results.map((winner) => ({
        ...winner,
        raceId: race.id,
        cupId: race.cupId,
        roundNumber: race.roundNumber,
        raceNumber: race.number,
      })),
    );
}

export function automaticAwardId(raceId: string, driverId: string) {
  return `auto:${raceId}:${driverId}`;
}

async function storeVictory(
  tx: Prisma.TransactionClient,
  { raceId, driverId, teamId }: { raceId: string; driverId: string; teamId: string },
) {
  await tx.circuitVictory.upsert({
    where: { raceId_driverId: { raceId, driverId } },
    create: { raceId, driverId, teamId },
    update: { teamId },
  });
}

export async function recoverTrackVictories(tx: Prisma.TransactionClient, trackId: string) {
  const winners = await eligibleWinners(tx, { trackId });
  for (const winner of winners) await storeVictory(tx, winner);
}

export async function reconcileRaceVictories(
  tx: Prisma.TransactionClient,
  raceId: string,
  trackId: string,
) {
  const setting = await tx.emblematicTrack.findUnique({
    where: { trackId },
    select: { active: true },
  });
  if (!setting) return;
  const winners = await eligibleWinners(tx, { id: raceId });
  await tx.circuitVictory.deleteMany({
    where: { raceId, driverId: { notIn: winners.map(({ driverId }) => driverId) } },
  });
  if (setting.active) {
    for (const winner of winners) await storeVictory(tx, winner);
  }
}
