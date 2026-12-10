import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { driversSchema } from '@ring-racers/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedDriverAssets } from '../src/services/seed-driver-assets.js';
import { seedFoundation } from '../src/services/seed-foundation.js';

const migration = new URL(
  '../prisma/migrations/20261209000000_initial/migration.sql',
  import.meta.url,
);
const imageMigration = new URL(
  '../prisma/migrations/20261210000000_driver_image_variants/migration.sql',
  import.meta.url,
);
const competitionMigration = new URL(
  '../prisma/migrations/20261210010000_competition/migration.sql',
  import.meta.url,
);

let directory: string;
let file: string;
let database: PrismaClient;

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'ring-racers-test-'));
  file = join(directory, 'test.db');
  const sqlite = new DatabaseSync(file);
  try {
    sqlite.exec(await readFile(migration, 'utf8'));
    sqlite
      .prepare('INSERT INTO "Driver" ("id", "name", "iconPath") VALUES (?, ?, ?)')
      .run('legacy-robotnik', 'Dr. Eggman', '/assets/legacy-robotnik.png');
    sqlite.exec(await readFile(imageMigration, 'utf8'));
    sqlite.exec(await readFile(competitionMigration, 'utf8'));
  } finally {
    sqlite.close();
  }
  database = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: file }) });
  await seedFoundation(database);
  await seedDriverAssets(database);
});

afterAll(async () => {
  await database?.$disconnect();
  if (file) {
    await Promise.all(
      ['', '-journal', '-shm', '-wal'].map((suffix) => rm(file + suffix, { force: true })),
    );
  }
  if (directory) await rmdir(directory);
});

describe('Fundación de la API y SQLite', () => {
  it('responde con el estado real de una base inicial sin copas', async () => {
    const api = request(createApp(database));
    await api.get('/api/health').expect(200, { status: 'ok' });
    await api.get('/api/dashboard').expect(200, { activeCup: null });
    await api.get('/api/no-existe').expect(404, {
      error: { code: 'NOT_FOUND', message: 'Ruta no encontrada.' },
    });
  });

  it('precarga los circuitos del encargo y sirve sus imágenes', async () => {
    const api = request(createApp(database));
    const response = await api.get('/api/tracks/emblematic').expect(200);
    expect(response.body.map((track: { name: string }) => track.name)).toEqual([
      'City Scape',
      'Death Egg',
      'Las Vegas',
      'Speed Highway',
    ]);
    await api
      .get('/assets/tracks/RR_SpeedHighway_PICTURE.png')
      .expect('Content-Type', /image\/png/)
      .expect(200);
  });

  it('asocia los 78 sprites y conserva la identidad y el icono anteriores a la migración', async () => {
    const api = request(createApp(database));
    const response = await api.get('/api/drivers').expect(200);
    const drivers = driversSchema.parse(response.body);
    expect(drivers).toHaveLength(26);
    expect(
      drivers.every(
        ({ portraitPath, rankingIconPath, minimapIconPath }) =>
          portraitPath && rankingIconPath && minimapIconPath,
      ),
    ).toBe(true);
    const robotnik = drivers.find((driver) => driver.name === 'Dr. Robotnik');
    expect(robotnik).toEqual({
      id: 'legacy-robotnik',
      name: 'Dr. Robotnik',
      iconPath: '/assets/legacy-robotnik.png',
      portraitPath: '/assets/characters/portraits/dr-robotnik.png',
      rankingIconPath: '/assets/characters/ranking/dr-robotnik.png',
      minimapIconPath: '/assets/characters/minimap/dr-robotnik.png',
    });

    for (const variant of ['portraits', 'ranking', 'minimap']) {
      await api
        .get(`/assets/characters/${variant}/dr-robotnik.png`)
        .expect('Content-Type', /image\/png/)
        .expect(200);
    }
  });

  it('repite la asociación de imágenes sin duplicar pilotos ni sustituir rutas asignadas', async () => {
    const name = 'Sonic';
    const customPath = '/assets/custom-sonic.png';
    const driver = await database.driver.update({
      where: { name },
      data: { portraitPath: customPath },
    });
    try {
      await seedDriverAssets(database);
      expect(await database.driver.count()).toBe(26);
      expect(await database.driver.findUnique({ where: { name } })).toMatchObject({
        id: driver.id,
        portraitPath: customPath,
      });
    } finally {
      await database.driver.update({
        where: { name },
        data: { portraitPath: '/assets/characters/portraits/sonic.png' },
      });
    }
  });

  it('guarda la escala oficial una vez y preserva los cambios de catálogo al repetir el seed', async () => {
    const speeds = await database.track.update({
      where: { name: 'Speed Highway' },
      data: { imagePath: '/assets/tracks/custom.png' },
    });
    try {
      await seedFoundation(database);
      expect(await database.scoringSystem.count()).toBe(1);
      expect(await database.track.count()).toBe(4);
      expect(await database.track.findUnique({ where: { id: speeds.id } })).toMatchObject({
        imagePath: '/assets/tracks/custom.png',
      });
    } finally {
      await database.track.update({
        where: { id: speeds.id },
        data: { imagePath: '/assets/tracks/RR_SpeedHighway_PICTURE.png' },
      });
    }

    const positions = await database.scoringPosition.findMany({
      orderBy: { position: 'asc' },
      select: { position: true, points: true },
    });
    expect(positions).toEqual(
      [25, 18, 15, 12, 10, 8, 6, 4, 2, 1].map((points, index) => ({
        position: index + 1,
        points,
      })),
    );
  });

  it('preserva el equipo histórico y rechaza el cruce de copas y los duplicados', async () => {
    const scoring = await database.scoringSystem.findUniqueOrThrow({
      where: { code: 'ring-racers-v1' },
    });
    const oldCup = await database.cup.create({
      data: {
        number: 1,
        name: 'Copa de prueba anterior',
        status: 'FINISHED',
        scoringSystemId: scoring.id,
      },
    });
    const nextCup = await database.cup.create({
      data: {
        number: 2,
        name: 'Copa de prueba activa',
        status: 'IN_PROGRESS',
        scoringSystemId: scoring.id,
      },
    });
    const driver = await database.driver.create({ data: { name: 'Piloto de prueba A' } });
    const otherDriver = await database.driver.create({ data: { name: 'Piloto de prueba B' } });
    const firstTeam = await database.team.create({ data: { name: 'Escudería de prueba A' } });
    const secondTeam = await database.team.create({ data: { name: 'Escudería de prueba B' } });
    await database.cupTeam.createMany({
      data: [
        { cupId: oldCup.id, teamId: firstTeam.id },
        { cupId: oldCup.id, teamId: secondTeam.id },
        { cupId: nextCup.id, teamId: secondTeam.id },
      ],
    });
    await database.cupEntry.createMany({
      data: [
        { cupId: oldCup.id, driverId: driver.id, teamId: firstTeam.id },
        { cupId: oldCup.id, driverId: otherDriver.id, teamId: firstTeam.id },
      ],
    });

    const round = await database.round.create({
      data: { cupId: oldCup.id, number: 1, name: 'Ronda de prueba' },
    });
    const track = await database.track.findUniqueOrThrow({ where: { name: 'City Scape' } });
    const race = await database.race.create({
      data: { cupId: oldCup.id, roundNumber: round.number, number: 1, trackId: track.id },
    });
    const data = {
      raceId: race.id,
      cupId: oldCup.id,
      driverId: driver.id,
      teamId: firstTeam.id,
      position: 1,
      points: 25,
    };
    const result = await database.result.create({ data });
    await database.cupEntry.create({
      data: { cupId: nextCup.id, driverId: driver.id, teamId: secondTeam.id },
    });
    await database.cupEntry.create({
      data: { cupId: nextCup.id, driverId: otherDriver.id, teamId: secondTeam.id },
    });
    await expect(database.result.create({ data: { ...data, position: 2 } })).rejects.toMatchObject({
      code: 'P2002',
    });
    await expect(
      database.result.create({ data: { ...data, driverId: otherDriver.id } }),
    ).rejects.toMatchObject({ code: 'P2002' });
    await expect(
      database.result.create({
        data: { ...data, driverId: otherDriver.id, position: 2, teamId: secondTeam.id },
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
    await expect(
      database.result.create({
        data: {
          ...data,
          cupId: nextCup.id,
          driverId: otherDriver.id,
          position: 2,
          teamId: secondTeam.id,
        },
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
    await expect(
      database.cupEntry.update({
        where: { cupId_driverId: { cupId: oldCup.id, driverId: driver.id } },
        data: { teamId: secondTeam.id },
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
    expect(await database.result.findUnique({ where: { id: result.id } })).toMatchObject({
      teamId: firstTeam.id,
    });
    await request(createApp(database))
      .get('/api/dashboard')
      .expect(200, { activeCup: { number: 2, name: 'Copa de prueba activa' } });
  });
});
