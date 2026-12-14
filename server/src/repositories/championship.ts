import type { PrismaClient } from '../generated/prisma/client.js';
import { hasEmblematicSchema, listCircuitSettings } from '../services/emblematic/catalog.js';

export function findActiveCup(database: PrismaClient) {
  return database.cup.findFirst({
    where: { status: 'IN_PROGRESS' },
    orderBy: { number: 'desc' },
    select: { number: true, name: true },
  });
}

export async function listEmblematicTracks(database: PrismaClient) {
  const tracks = await listCircuitSettings(database, await hasEmblematicSchema(database));
  return tracks.filter((track) => track.active);
}
