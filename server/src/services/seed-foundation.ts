import type { PrismaClient } from '../generated/prisma/client.js';

const defaultPoints = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export const emblematicTracks = [
  {
    name: 'City Scape',
    catalogKey: 'city-scape',
    imagePath: '/assets/tracks/RR_CityEscape_PICTURE.png',
  },
  {
    name: 'Las Vegas',
    catalogKey: 'las-vegas',
    imagePath: '/assets/tracks/RR_LasVegas_PICTURE.png',
  },
  {
    name: 'Death Egg',
    catalogKey: 'death-egg',
    imagePath: '/assets/tracks/RR_DeathEgg_PICTURE.png',
  },
  {
    name: 'Speed Highway',
    catalogKey: 'speed-highway',
    imagePath: '/assets/tracks/RR_SpeedHighway_PICTURE.png',
  },
];

export async function seedFoundation(database: PrismaClient) {
  await database.$transaction(async (transaction) => {
    await transaction.scoringSystem.upsert({
      where: { code: 'ring-racers-v1' },
      update: {},
      create: {
        code: 'ring-racers-v1',
        name: 'Puntuación estándar',
        positions: {
          create: defaultPoints.map((points, index) => ({ position: index + 1, points })),
        },
      },
    });
    for (const track of emblematicTracks) {
      if (await transaction.track.findUnique({ where: { catalogKey: track.catalogKey } })) continue;
      await transaction.track.upsert({
        where: { name: track.name },
        update: { catalogKey: track.catalogKey },
        create: { ...track, isEmblematic: true },
      });
    }
  });
}
