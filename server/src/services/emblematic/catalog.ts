import type { CircuitSetting } from '@ring-racers/shared';
import type { Prisma } from '../../generated/prisma/client.js';
import { verify } from '../competition/errors.js';

export async function hasEmblematicSchema(db: Prisma.TransactionClient) {
  const [row] = await db.$queryRaw<{ name: string }[]>`
    SELECT name FROM sqlite_schema WHERE type = 'table' AND name = 'EmblematicTrack'
  `;
  return Boolean(row);
}

export async function requireEmblematicSchema(db: Prisma.TransactionClient) {
  verify(
    await hasEmblematicSchema(db),
    'La gestión de circuitos requiere aplicar la migración.',
    409,
  );
}

export async function listCircuitSettings(
  db: Prisma.TransactionClient,
  enabled: boolean,
): Promise<CircuitSetting[]> {
  if (!enabled) {
    const tracks = await db.track.findMany({
      where: { isEmblematic: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, imagePath: true },
    });
    return tracks.map((track) => ({ ...track, active: true, sortOrder: 0 }));
  }
  const tracks = await db.emblematicTrack.findMany({
    orderBy: [{ sortOrder: 'asc' }, { displayName: 'asc' }],
  });
  return tracks.map(({ trackId, displayName, assetPath, imageId, active, sortOrder }) => ({
    id: trackId,
    name: displayName,
    imagePath: imageId ? `/api/track-images/${imageId}` : assetPath,
    active,
    sortOrder,
  }));
}
