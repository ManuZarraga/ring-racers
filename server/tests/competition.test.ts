import { mkdtemp, readdir, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import type { CompetitionView, CupInput, CupView } from '@ring-racers/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readHistoryManifest } from '../prisma/history-manifest.js';
import { importHistorical } from '../prisma/import-history.js';
import { createApp } from '../src/app.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedCompetitionCatalog } from '../src/services/competition/catalog.js';
import { seedDriverAssets } from '../src/services/seed-driver-assets.js';
import { seedFoundation } from '../src/services/seed-foundation.js';

let directory: string;
let file: string;
let database: PrismaClient;

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'ring-racers-competition-'));
  file = join(directory, 'competition.db');
  const sqlite = new DatabaseSync(file);
  try {
    const root = new URL('../prisma/migrations/', import.meta.url);
    const migrations = (await readdir(root, { withFileTypes: true })).filter((item) =>
      item.isDirectory(),
    );
    for (const { name } of migrations.sort((first, second) =>
      first.name.localeCompare(second.name),
    )) {
      sqlite.exec(await readFile(new URL(`${name}/migration.sql`, root), 'utf8'));
    }
  } finally {
    sqlite.close();
  }
  database = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: file }) });
  await seedFoundation(database);
  await seedDriverAssets(database);
  await seedCompetitionCatalog(database);
  await importHistorical(database, await readHistoryManifest());
}, 30_000);

afterAll(async () => {
  await database?.$disconnect();
  if (file)
    await Promise.all(
      ['', '-journal', '-wal', '-shm'].map((suffix) => rm(file + suffix, { force: true })),
    );
  if (directory) await rmdir(directory);
});

function server() {
  return request(createApp(database));
}

async function getView() {
  return (await server().get('/api/competition').expect(200)).body as CompetitionView;
}

const last = (view: CompetitionView, number: number) =>
  view.cups.find((cup) => cup.number === number)!;
const driverNames = (view: CompetitionView) =>
  new Map(view.drivers.map(({ id, name }) => [id, name]));
const teamNames = (view: CompetitionView) => new Map(view.teams.map(({ id, name }) => [id, name]));

describe('Archivo de competición', () => {
  it('conserva puntos, podios, participaciones y procedencia de las ocho Copas', async () => {
    const repeated = await importHistorical(database, await readHistoryManifest());
    expect(repeated).toEqual({ inserted: [], skipped: [1, 2, 3, 4, 5, 6, 7, 8] });
    const counts = await database.$transaction([
      database.team.count(),
      database.driver.count(),
      database.cup.count(),
      database.round.count(),
      database.cupEntry.count(),
      database.cupTeam.count(),
      database.historicalRoundScore.count(),
      database.historicalDriverStanding.count(),
      database.historicalTeamStanding.count(),
      database.historicalRaceWinner.count(),
      database.historicalAward.count(),
      database.result.count(),
      database.race.count(),
    ]);
    expect(counts).toEqual([13, 26, 8, 40, 112, 56, 560, 112, 56, 197, 5, 0, 0]);
    const view = await getView();
    const names = driverNames(view);
    const teams = teamNames(view);
    const ordered = [...view.cups].reverse();
    expect(ordered.map((cup) => names.get(cup.standings.drivers[0]!.id))).toEqual([
      'Espio',
      'Emerl',
      'Headdy',
      'Headdy',
      'Bean',
      'Bark',
      'Bean',
      'Maruyama',
    ]);
    expect(ordered.map((cup) => teams.get(cup.standings.teams[0]!.id))).toEqual([
      'Chaotix',
      'Gyzoid',
      'Treasure',
      'Hooligans',
      'Hooligans',
      'Hooligans',
      'Hooligans',
      'Gyzoid',
    ]);
    expect(last(view, 6).standings.drivers[0]!.points).toBe(458);
    expect(
      view.drivers
        .filter((driver) => driver.name === 'Dr. Robotnik' || driver.name === 'Dr. Eggman')
        .map((driver) => driver.name),
    ).toEqual(['Dr. Robotnik']);
    expect(
      await database.cupEntry.count({ where: { recordedName: 'Dr. Eggman' } }),
    ).toBeGreaterThan(0);
    expect(ordered.every((cup) => cup.archive && cup.status === 'FINISHED')).toBe(true);
    for (const cup of ordered) {
      expect(cup.standings.drivers.reduce((sum, row) => sum + row.points, 0)).toEqual(
        cup.standings.teams.reduce((sum, row) => sum + row.points, 0),
      );
    }
    expect(
      ordered
        .flatMap((cup) => Object.values(cup.stats.doubles))
        .reduce((sum, count) => sum + count, 0),
    ).toBe(23);
    expect(
      view.awards
        .map(({ trackId, driverId }) => [
          view.tracks.find((track) => track.id === trackId)?.name,
          names.get(driverId),
        ])
        .sort(),
    ).toEqual([
      ['City Scape', 'Fang'],
      ['City Scape', 'Maruyama'],
      ['Death Egg', 'Silver'],
      ['Las Vegas', 'Bean'],
      ['Speed Highway', 'Knuckles'],
    ]);
  });

  it('reconstruye los cortes de Copa 8 y conserva los huecos de Copa 2', async () => {
    const view = await getView();
    const cup = last(view, 8);
    const names = driverNames(view);
    const teams = teamNames(view);
    const round = cup.rounds[0]!;
    expect(round.winners.map(({ driverId }) => names.get(driverId))).toEqual([
      'Headdy',
      'Tails',
      'Maruyama',
      'Tails',
      'Rouge',
    ]);
    expect(last(view, 2).rounds[0]!.winners.map(({ number }) => number)).toEqual([2, 3, 4, 5]);
    const cut = cup.cuts[0]!;
    expect(cut.drivers.slice(0, 3).map(({ id, points }) => [names.get(id), points])).toEqual([
      ['Tails', 82],
      ['Maruyama', 74],
      ['Mighty', 59],
    ]);
    expect(
      cut.teams
        .slice(0, 2)
        .map(({ id, points, position, tied }) => [teams.get(id), points, position, tied]),
    ).toEqual([
      ['Treasure', 117, 1, true],
      ['Xtreme Tech', 117, 1, true],
    ]);
    expect(
      cup.standings.drivers.slice(0, 3).map(({ id, points }) => [names.get(id), points]),
    ).toEqual([
      ['Maruyama', 402],
      ['Emerl', 321],
      ['Rouge', 291],
    ]);
    expect(
      cup.standings.teams.slice(0, 3).map(({ id, points }) => [teams.get(id), points]),
    ).toEqual([
      ['Gyzoid', 612],
      ['Treasure', 585],
      ['Xtreme Tech', 451],
    ]);
    expect(view.nextCup.number).toBe(9);
    expect(
      view.nextCup.gameCupIds.map((id) => view.gameCups.find((round) => round.id === id)?.name),
    ).toEqual(['Lightning Cup', 'Flame Cup', 'Super Cup', 'Egg Cup', 'Goggles Cup']);
  });
});

describe('Operación de una Copa', () => {
  it('crea la Copa 9, valida el calendario y conserva su alineación al editar el catálogo', async () => {
    const original = await getView();
    const previous = last(original, 8);
    const participants = [...new Set(previous.entries.map(({ teamId }) => teamId))].map(
      (teamId) => ({
        teamId,
        driverIds: previous.entries
          .filter((entry) => entry.teamId === teamId)
          .map(({ driverId }) => driverId),
      }),
    );
    const trackId = original.tracks.find(({ name }) => name === 'City Scape')!.id;
    const body: CupInput = {
      name: 'Copa 9',
      teams: participants,
      rounds: original.nextCup.gameCupIds.map((gameCupId) => ({ gameCupId, trackIds: [] })),
    };
    await server().put(`/api/cups/${previous.id}`).send(body).expect(409);
    const { id } = (await server().post('/api/cups').send(body).expect(201)).body as { id: string };
    await server().post(`/api/cups/${id}/start`).expect(409);
    body.rounds = body.rounds.map((round, index) => ({
      ...round,
      trackIds: index === 0 ? [trackId, trackId] : [trackId],
    }));
    await server().put(`/api/cups/${id}`).send(body).expect(200);
    const driverId = participants[0]!.driverIds[0]!;
    await server()
      .put(`/api/catalog/lineup/${driverId}`)
      .send({ teamId: participants[1]!.teamId })
      .expect(200);
    await server().post(`/api/cups/${id}/start`).expect(200);
    const view = await getView();
    expect(last(view, 9)).toMatchObject({ id, number: 9, status: 'IN_PROGRESS' });
    expect(last(view, 9).entries.find((entry) => entry.driverId === driverId)?.teamId).toBe(
      participants[0]!.teamId,
    );
    expect(last(view, 8).entries.find((entry) => entry.driverId === driverId)?.teamId).toBe(
      participants[0]!.teamId,
    );
  });

  it('recalcula puntuación, progresión, victorias, dobletes, galardones y cierre con empate', async () => {
    let view = await getView();
    let cup: CupView = last(view, 9);
    const first = cup.rounds[0]!.races[0]!;
    const resultUrl = `/api/races/${first.id}/results`;
    const order = cup.entries.map(({ driverId }) => driverId);
    const [leader, second] = order;
    const alternated = [second!, leader!, ...order.slice(2)];
    const separated = [leader!, order[2]!, second!, ...order.slice(3)];
    await server()
      .put(resultUrl)
      .send({ driverIds: Array(order.length).fill(leader) })
      .expect(400);
    await server().put(resultUrl).send({ driverIds: order }).expect(200);
    view = await getView();
    cup = last(view, 9);
    expect(cup.rounds[0]!.races[0]!.results.map((result) => result.points)).toEqual([
      25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0, 0, 0,
    ]);
    expect(cup.stats.completedRaces).toBe(1);
    expect(Object.values(cup.stats.doubles)).toEqual([1]);
    expect(
      view.awards.filter((award) => award.cupId === cup.id).map((award) => award.driverId),
    ).toEqual([leader]);
    await server().put(resultUrl).send({ driverIds: separated }).expect(200);
    expect(Object.values(last(await getView(), 9).stats.doubles)).toEqual([]);
    await server().put(resultUrl).send({ driverIds: alternated }).expect(200);
    expect(
      (await getView()).awards
        .filter((award) => award.cupId === cup.id)
        .map((award) => award.driverId),
    ).toEqual([second]);
    await server().delete(resultUrl).expect(200);
    view = await getView();
    expect(last(view, 9).stats.completedRaces).toBe(0);
    expect(view.awards).toHaveLength(5);
    await server().post(`/api/cups/${cup.id}/finish`).send({ confirmTies: false }).expect(409);

    const races = cup.rounds.flatMap((round) => round.races);
    for (const [index, race] of races.entries()) {
      await server()
        .put(`/api/races/${race.id}/results`)
        .send({ driverIds: index % 2 ? alternated : order })
        .expect(200);
    }
    view = await getView();
    cup = last(view, 9);
    expect(cup.rounds.every((round) => round.completed)).toBe(true);
    expect(
      cup.standings.drivers
        .slice(0, 2)
        .map(({ position, points, tied }) => [position, points, tied]),
    ).toEqual([
      [1, 129, true],
      [1, 129, true],
    ]);
    expect(view.awards.filter((award) => award.cupId === cup.id)).toHaveLength(6);
    const warning = await server()
      .post(`/api/cups/${cup.id}/finish`)
      .send({ confirmTies: false })
      .expect(409);
    expect(warning.body.error.code).toBe('PODIUM_TIE');
    await server().post(`/api/cups/${cup.id}/finish`).send({ confirmTies: true }).expect(200);
    expect(last(await getView(), 9).status).toBe('FINISHED');
    await server().delete(resultUrl).expect(409);
  });
});
