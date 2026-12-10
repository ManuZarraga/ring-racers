import type { PrismaClient } from '../generated/prisma/client.js';

export function findActiveCup(database: PrismaClient) {
  return database.cup.findFirst({
    where: { status: 'IN_PROGRESS' },
    orderBy: { number: 'desc' },
    select: { number: true, name: true },
  });
}

export function listEmblematicTracks(database: PrismaClient) {
  return database.track.findMany({
    where: { isEmblematic: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, imagePath: true },
  });
}
