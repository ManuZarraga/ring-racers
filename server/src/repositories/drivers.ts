import type { PrismaClient } from '../generated/prisma/client.js';

export function listDrivers(database: PrismaClient) {
  return database.driver.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      iconPath: true,
      portraitPath: true,
      rankingIconPath: true,
      minimapIconPath: true,
    },
  });
}
