import type { EmblematicTrackInput, RecoverableWinner } from '@ring-racers/shared';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { verify } from '../competition/errors.js';
import { automaticAwardId, eligibleWinners, recoverTrackVictories } from './automatic-awards.js';
import { awardSlot, readAwardState } from './award-view.js';
import { validateTrackImage } from './images.js';

export async function previewRecovery(
  tx: Prisma.TransactionClient,
  trackId: string,
): Promise<RecoverableWinner[]> {
  verify(
    await tx.track.findUnique({ where: { id: trackId }, select: { id: true } }),
    'Circuito inexistente.',
    404,
  );
  const [winners, { all, awards }] = await Promise.all([
    eligibleWinners(tx, { trackId }),
    readAwardState(tx, trackId),
  ]);
  const used = new Set(
    awards.flatMap((award) =>
      !award.voided && award.raceId ? [awardSlot(award.raceId, award.driverId)] : [],
    ),
  );
  return winners.map((winner) => {
    const id = automaticAwardId(winner.raceId, winner.driverId);
    return { ...winner, willAdd: !all.has(id) && !used.has(id) };
  });
}

export async function saveEmblematicTrack(
  db: PrismaClient,
  trackId: string,
  input: EmblematicTrackInput,
  create: boolean,
) {
  const image = input.image ? await validateTrackImage(input.image) : undefined;
  return db.$transaction(async (tx) => {
    verify(
      await tx.track.findUnique({ where: { id: trackId }, select: { id: true } }),
      'Circuito inexistente.',
      404,
    );
    const previous = await tx.emblematicTrack.findUnique({ where: { trackId } });
    if (create) verify(!previous, 'El circuito ya figura en el catálogo emblemático.', 409);
    else verify(previous, 'Circuito emblemático inexistente.', 404);
    verify(previous || image, 'Cargá una imagen representativa.');
    if (image) await tx.trackImage.upsert({ where: { id: image.id }, create: image, update: {} });
    const data = {
      displayName: input.displayName,
      sortOrder: input.sortOrder,
      active: input.active,
      ...(image ? { imageId: image.id, assetPath: null } : {}),
    };
    if (create) await tx.emblematicTrack.create({ data: { trackId, ...data } });
    else await tx.emblematicTrack.update({ where: { trackId }, data });
    if (input.active && input.recover) await recoverTrackVictories(tx, trackId);
    return { id: trackId };
  });
}
