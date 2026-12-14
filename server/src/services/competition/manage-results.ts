import { randomUUID } from 'node:crypto';
import { driversPerCup, pointsByPlace, scoreRace } from '@ring-racers/shared';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { hasEmblematicSchema } from '../emblematic/catalog.js';
import { reconcileRaceVictories } from '../emblematic/automatic-awards.js';
import { CompetitionError, verify } from './errors.js';
import { hasRaceTieSchema } from './race-ties-schema.js';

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

export async function saveResults(database: PrismaClient, id: string, finishGroups: string[][]) {
  return database.$transaction(async (tx) => {
    const { race, cup } = await editableRace(tx, id);
    const entries = await tx.cupEntry.findMany({ where: { cupId: cup.id } });
    const teamIds = new Map(entries.map(({ driverId, teamId }) => [driverId, teamId]));
    const driverIds = finishGroups.flat();
    verify(
      entries.length === driversPerCup &&
        driverIds.length === driversPerCup &&
        new Set(driverIds).size === driversPerCup &&
        finishGroups.every((group) => group.length > 0) &&
        driverIds.every((id) => teamIds.has(id)),
      'Ordená a los catorce pilotos inscritos una sola vez.',
    );
    const tiesEnabled = await hasRaceTieSchema(tx);
    if (!tiesEnabled && finishGroups.some((group) => group.length > 1)) {
      throw new CompetitionError(
        409,
        'Los empates de carrera requieren aplicar la migración de resultados.',
        'RACE_TIES_MIGRATION_REQUIRED',
      );
    }
    const scoring = scoreRace(finishGroups, pointsByPlace(cup.scoringSystem.positions));
    verify(
      scoring.distributedPoints === scoring.availablePoints - scoring.discardedPoints &&
        scoring.results.every(({ points }) => Number.isInteger(points) && points >= 0),
      'La puntuación calculada no coincide con los puestos ocupados.',
      500,
    );
    const data = scoring.results.map((result) => ({
      ...result,
      raceId: race.id,
      cupId: cup.id,
      teamId: teamIds.get(result.driverId)!,
    }));
    await tx.result.deleteMany({ where: { raceId: id } });
    if (tiesEnabled) {
      await tx.result.createMany({ data });
    } else {
      // Keep the legacy schema usable while the race ties migration is pending.
      const rows = data.map(
        ({ raceId, cupId, driverId, teamId, position, points }) =>
          Prisma.sql`(${randomUUID()}, ${raceId}, ${cupId}, ${driverId}, ${teamId}, ${position}, ${points})`,
      );
      await tx.$executeRaw`
        INSERT INTO "Result" ("id", "raceId", "cupId", "driverId", "teamId", "position", "points")
        VALUES ${Prisma.join(rows)}
      `;
    }
    await tx.race.update({ where: { id }, data: { completedAt: race.completedAt ?? new Date() } });
    if (await hasEmblematicSchema(tx)) await reconcileRaceVictories(tx, id, race.trackId);
    const { availablePoints, distributedPoints, discardedPoints } = scoring;
    return { id, availablePoints, distributedPoints, discardedPoints };
  });
}

export async function removeResults(database: PrismaClient, id: string) {
  return database.$transaction(async (tx) => {
    const { race } = await editableRace(tx, id);
    await tx.result.deleteMany({ where: { raceId: id } });
    await tx.race.update({ where: { id }, data: { completedAt: null } });
    if (await hasEmblematicSchema(tx)) await reconcileRaceVictories(tx, id, race.trackId);
    return { id };
  });
}
