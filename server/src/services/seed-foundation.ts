import type { PrismaClient } from '../generated/prisma/client.js';

const defaultPoints = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

const emblematicTracks = [
  { name: 'City Scape', imagePath: '/assets/tracks/RR_CityEscape_PICTURE.png' },
  { name: 'Las Vegas', imagePath: '/assets/tracks/RR_LasVegas_PICTURE.png' },
  { name: 'Death Egg', imagePath: '/assets/tracks/RR_DeathEgg_PICTURE.png' },
  { name: 'Speed Highway', imagePath: '/assets/tracks/RR_SpeedHighway_PICTURE.png' },
];

export async function seedFoundation(database: PrismaClient) {
  await database.$transaction([
    database.scoringSystem.upsert({
      where: { code: 'ring-racers-v1' },
      update: {},
      create: {
        code: 'ring-racers-v1',
        name: 'Puntuación estándar',
        positions: {
          create: defaultPoints.map((points, index) => ({ position: index + 1, points })),
        },
      },
    }),
    ...emblematicTracks.map((track) =>
      database.track.upsert({
        where: { name: track.name },
        update: {},
        create: { ...track, isEmblematic: true },
      }),
    ),
  ]);
}
