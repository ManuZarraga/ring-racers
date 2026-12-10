import type { DeleteCupInput } from '@ring-racers/shared';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { backUpSqlite } from '../sqlite-backup.js';
import { verify } from './errors.js';

async function verifyDeletion(
  db: Prisma.TransactionClient,
  id: string,
  confirmation: DeleteCupInput,
) {
  const cup = await db.cup.findUnique({ where: { id } });
  verify(cup, 'Copa inexistente.', 404);
  verify(
    cup.standingsSource !== 'OFFICIAL_ARCHIVE',
    'Las Copas del archivo oficial están protegidas.',
    403,
  );
  verify(cup.name === confirmation.name, 'Escribí el nombre exacto de la Copa para confirmar.');
  verify(
    cup.status !== 'FINISHED' || confirmation.confirmFinished,
    'Confirma también la eliminación de una Copa finalizada.',
    409,
  );
  return cup;
}

export async function deleteCup(
  database: PrismaClient,
  id: string,
  confirmation: DeleteCupInput,
  backupDirectory?: string,
) {
  const cup = await verifyDeletion(database, id, confirmation);
  await backUpSqlite(database, `before-delete-cup-${cup.number}`, backupDirectory);
  return database.$transaction(async (tx) => {
    const current = await verifyDeletion(tx, id, confirmation);
    verify(
      current.status === cup.status,
      'La Copa cambió de estado. Revisá la información antes de eliminarla.',
      409,
    );
    const where = { cupId: id };
    await tx.historicalAward.deleteMany({ where });
    await tx.historicalRaceWinner.deleteMany({ where });
    await tx.historicalRoundScore.deleteMany({ where });
    await tx.historicalDriverStanding.deleteMany({ where });
    await tx.historicalTeamStanding.deleteMany({ where });
    await tx.historicalTeamDoubleFinish.deleteMany({ where });
    await tx.result.deleteMany({ where });
    await tx.race.deleteMany({ where });
    await tx.round.deleteMany({ where });
    await tx.cupEntry.deleteMany({ where });
    await tx.cupTeam.deleteMany({ where });
    await tx.cup.delete({ where: { id } });
    return { id };
  });
}
