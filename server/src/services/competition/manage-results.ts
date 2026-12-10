import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { verify } from './errors.js';

async function editableRace(tx: Prisma.TransactionClient, id: string) {
  const race = await tx.race.findUnique({
    where: { id },
    include: {
      round: { include: { cup: { include: { scoringSystem: { include: { positions: true } } } } } },
    },
  });
  verify(race, 'Carrera inexistente.', 404);
  const cup = race.round.cup;
  verify(
    cup.status === 'IN_PROGRESS' && cup.standingsSource === 'RESULTS',
    'La Copa debe estar en curso para editar resultados.',
    409,
  );
  return { race, cup };
}

export async function saveResults(database: PrismaClient, id: string, driverIds: string[]) {
  return database.$transaction(async (tx) => {
    const { race, cup } = await editableRace(tx, id);
    const entries = await tx.cupEntry.findMany({ where: { cupId: cup.id } });
    const teamIds = new Map(entries.map(({ driverId, teamId }) => [driverId, teamId]));
    verify(
      driverIds.length === entries.length &&
        new Set(driverIds).size === entries.length &&
        driverIds.every((id) => teamIds.has(id)),
      'Ordena a todos los pilotos inscritos una sola vez.',
    );
    const points = new Map(
      cup.scoringSystem.positions.map(({ position, points }) => [position, points]),
    );
    await tx.result.deleteMany({ where: { raceId: id } });
    await tx.result.createMany({
      data: driverIds.map((driverId, index) => ({
        raceId: id,
        cupId: cup.id,
        driverId,
        teamId: teamIds.get(driverId)!,
        position: index + 1,
        points: points.get(index + 1) ?? 0,
      })),
    });
    await tx.race.update({ where: { id }, data: { completedAt: race.completedAt ?? new Date() } });
    return { id };
  });
}

export async function removeResults(database: PrismaClient, id: string) {
  return database.$transaction(async (tx) => {
    await editableRace(tx, id);
    await tx.result.deleteMany({ where: { raceId: id } });
    await tx.race.update({ where: { id }, data: { completedAt: null } });
    return { id };
  });
}
