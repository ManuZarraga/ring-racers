import { mkdtemp, readdir, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import type {
  AwardManagement,
  CompetitionView,
  CupInput,
  CupView,
  RecoverableWinner,
} from '@ring-racers/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readHistoryManifest } from '../prisma/history-manifest.js';
import { importHistorical } from '../prisma/import-history.js';
import { createApp } from '../src/app.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedCompetitionCatalog } from '../src/services/competition/catalog.js';
import { repairEmptyPendingCalendars } from '../src/services/competition/cup-calendar.js';
import { seedDriverAssets } from '../src/services/seed-driver-assets.js';
import { seedFoundation } from '../src/services/seed-foundation.js';
import { applyMigrations } from './apply-migrations.js';

let directory: string;
let file: string;
let database: PrismaClient;

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'ring-racers-competition-'));
  file = join(directory, 'competition.db');
  const sqlite = new DatabaseSync(file);
  try {
    await applyMigrations(sqlite);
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
  if (directory) {
    const backups = (await readdir(directory)).filter((name) => name.startsWith('before-'));
    await Promise.all(backups.map((name) => rm(join(directory, name))));
    await rmdir(directory);
  }
});

async function backupFiles() {
  return (await readdir(directory)).filter((name) => name.startsWith('before-delete-cup-'));
}

function server() {
  return request(createApp(database, directory));
}

async function getView() {
  return (await server().get('/api/competition').expect(200)).body as CompetitionView;
}

const last = (view: CompetitionView, number: number) =>
  view.cups.find((cup) => cup.number === number)!;
const driverNames = (view: CompetitionView) =>
  new Map(view.drivers.map(({ id, name }) => [id, name]));
const teamNames = (view: CompetitionView) => new Map(view.teams.map(({ id, name }) => [id, name]));

function cupInput(view: CompetitionView, name = 'Copa 9'): CupInput {
  const teamIds = [...new Set(last(view, 8).entries.map(({ teamId }) => teamId))];
  return {
    name,
    teams: teamIds.map((teamId) => ({
      teamId,
      driverIds: view.drivers
        .filter((driver) => driver.teamId === teamId && driver.active)
        .map(({ id }) => id),
    })),
    rounds: view.nextCup.gameCupIds.map((gameCupId) => ({ gameCupId })),
  };
}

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
    const second = cup.cuts.find(({ round, race }) => round === 2 && race === null)!;
    const rank = (rows: typeof cut.teams, names: Map<string, string>) =>
      new Map(rows.map(({ id, position }) => [names.get(id), position]));
    const movement = (
      first: Map<string | undefined, number>,
      next: Map<string | undefined, number>,
      name: string,
    ) => [first.get(name), next.get(name)];
    const firstDrivers = rank(cut.drivers, names);
    const secondDrivers = rank(second.drivers, names);
    expect(
      [
        'Tails',
        'Maruyama',
        'Rouge',
        'Mighty',
        'Dr. Robotnik',
        'Metal Sonic',
        'Headdy',
        'Jet',
        'Mecha Sonic',
        'Shadow',
        'Vector',
      ].map((name) => movement(firstDrivers, secondDrivers, name)),
    ).toEqual([
      [1, 1],
      [2, 2],
      [4, 3],
      [3, 4],
      [7, 5],
      [9, 7],
      [5, 8],
      [11, 9],
      [8, 9],
      [12, 11],
      [10, 11],
    ]);
    const firstTeams = rank(cut.teams, teams);
    const secondTeams = rank(second.teams, teams);
    expect(
      ['Xtreme Tech', 'Treasure', 'Gyzoid', 'Babylon', 'Hi-Spec Robo', 'Akcell', 'Chaotix'].map(
        (name) => movement(firstTeams, secondTeams, name),
      ),
    ).toEqual([
      [1, 1],
      [1, 2],
      [3, 3],
      [4, 4],
      [5, 5],
      [7, 6],
      [6, 7],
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
  it('carga las 30 Cups y sus 149 carreras en orden con los PNG originales', async () => {
    const before = await getView();
    expect(before.gameCups).toHaveLength(30);
    expect(before.tracks).toHaveLength(149);
    const mapIds = before.tracks.map(({ mapId }) => mapId);
    expect(new Set(mapIds).size).toBe(149);
    expect(mapIds).not.toContain(null);
    expect(mapIds).not.toContain('RR_DeathEggsEye');
    expect(mapIds).not.toContain('RR_MunicipalMeadow');
    expect(before.gameCups.some(({ name }) => name === 'Lost & Found')).toBe(false);
    const headers = await readdir(new URL('../../assets/cups/headers/', import.meta.url));
    const usedHeaders = before.gameCups.map(({ headerPath }) => headerPath?.split('/').at(-1));
    expect([...usedHeaders, 'Lost&Found_Header.png'].sort()).toEqual(headers.sort());
    for (const [name, filename] of [
      ['SPB Cup', 'SPBCup_Header.png'],
      ['Recycle Cup A', 'RecycleACup_Header.png'],
      ['Recycle Cup B', 'RecycleBCup_Header.png'],
    ])
      expect(before.gameCups.find((cup) => cup.name === name)?.headerPath).toBe(
        `/assets/cups/headers/${filename}`,
      );
    expect(
      before.gameCups
        .map(({ name, trackIds }) => trackIds.length === (name === 'Egg Cup' ? 4 : 5))
        .every(Boolean),
    ).toBe(true);
    const tracksFor = (name: string) =>
      before.gameCups
        .find((cup) => cup.name === name)
        ?.trackIds.map((id) => before.tracks.find((track) => track.id === id)?.mapId);
    expect(tracksFor('Lightning Cup')).toEqual([
      'RR_Metropolis',
      'RR_FrozenProduction',
      'RR_AqueductCrystal',
      'RR_NovaShore',
      'RR_Hydrocity',
    ]);
    expect(tracksFor('Egg Cup')).toEqual([
      'RR_HotShelter',
      'RR_SkySanctuary',
      'RR_LostColony',
      'RR_DeathEgg',
    ]);
    expect(
      before.tracks
        .filter(({ isEmblematic }) => isEmblematic)
        .map(({ name, mapId }) => [name, mapId]),
    ).toEqual([
      ['Abyss Garden Zone', 'RR_AbyssGarden'],
      ['Azure Axiom Zone', 'RR_AzureAxiom'],
      ['Blue Mountain Zone 2', 'RR_BlueMountain2'],
      ['City Scape', 'RR_CityEscape'],
      ['Crimson Core Zone', 'RR_CrimsonCore'],
      ['Death Egg', 'RR_DeathEgg'],
      ['Las Vegas', 'RR_LasVegas'],
      ["Operator's Overspace", 'RR_OperatorsOverspace'],
      ['Speed Highway', 'RR_SpeedHighway'],
      ['Thunder Piston Zone', 'RR_ThunderPiston'],
    ]);
    await seedCompetitionCatalog(database);
    expect(await getView()).toEqual(before);
    expect(await database.gameCupTrack.count()).toBe(149);
  });

  it('regenera calendarios pendientes con respaldo y preserva la edición y sus inscripciones', async () => {
    const before = await getView();
    const body = cupInput(before);
    const unknown = { gameCupId: 'no-such-cup' };
    await server()
      .post('/api/cups')
      .send({ ...body, rounds: [unknown, ...body.rounds.slice(1)] })
      .expect(400);
    const empty = await database.gameCup.create({ data: { name: 'Cup sin catálogo de prueba' } });
    await server()
      .post('/api/cups')
      .send({ ...body, rounds: [{ gameCupId: empty.id }, ...body.rounds.slice(1)] })
      .expect(409);
    await database.gameCup.delete({ where: { id: empty.id } });
    await server()
      .post('/api/cups')
      .send({ ...body, rounds: body.rounds.map((round) => ({ ...round, trackIds: ['manual'] })) })
      .expect(400);
    const { id } = (await server().post('/api/cups').send(body).expect(201)).body as { id: string };
    const pending = last(await getView(), 9);
    expect(pending.stats.totalRaces).toBe(24);
    expect(pending.calendarState).toBe('READY');
    expect(pending.rounds.map(({ races }) => races.length)).toEqual([5, 5, 5, 4, 5]);
    const changed = structuredClone(body);
    changed.rounds[3] = { gameCupId: before.gameCups.find(({ name }) => name === 'Ring Cup')!.id };
    await server().put(`/api/cups/${id}`).send(changed).expect(200);
    const updated = last(await getView(), 9);
    expect(updated.stats.totalRaces).toBe(25);
    expect(updated.rounds[0]!.races).toEqual(pending.rounds[0]!.races);
    expect(updated.rounds[3]!.name).toBe('Ring Cup');
    await server().put(`/api/cups/${id}`).send(body).expect(200);

    await database.race.deleteMany({ where: { cupId: id } });
    await server().post(`/api/cups/${id}/start`).expect(409);
    expect(await repairEmptyPendingCalendars(database, directory)).toEqual([9]);
    expect(await repairEmptyPendingCalendars(database, directory)).toEqual([]);
    expect(last(await getView(), 9)).toMatchObject({
      id,
      entries: pending.entries,
      calendarState: 'READY',
    });
    const repairBackups = (await readdir(directory)).filter((name) =>
      name.startsWith('before-repair-empty-'),
    );
    expect(repairBackups).toHaveLength(1);
    const restored = new DatabaseSync(join(directory, repairBackups[0]!), { readOnly: true });
    try {
      expect(
        restored.prepare('SELECT COUNT(*) AS count FROM Race WHERE cupId = ?').get(id),
      ).toMatchObject({ count: 0 });
    } finally {
      restored.close();
    }

    await database.race.deleteMany({ where: { cupId: id, roundNumber: 1, number: 1 } });
    expect(await repairEmptyPendingCalendars(database, directory)).toEqual([]);
    expect(last(await getView(), 9).calendarState).toBe('OUTDATED');
    await server().put(`/api/cups/${id}`).send(body).expect(409);
    await server()
      .post(`/api/cups/${id}/regenerate-calendar`)
      .send({ rounds: body.rounds })
      .expect(200);
    expect(last(await getView(), 9)).toMatchObject({
      id,
      entries: pending.entries,
      calendarState: 'READY',
    });
    await server()
      .post(`/api/cups/${last(before, 8).id}/regenerate-calendar`)
      .send({ rounds: body.rounds })
      .expect(409);
    await server().delete(`/api/cups/${id}`).send({ name: pending.name }).expect(200);
    const deletionBackup = (await backupFiles())[0]!;
    await rm(join(directory, deletionBackup));
    expect(await getView()).toEqual(before);
  });

  it('exige siete equipos activos, dos pilotos activos por equipo y alineaciones vigentes', async () => {
    const view = await getView();
    const body = cupInput(view);
    const [first, second, ...other] = body.teams;
    const invalid = [
      body.teams.slice(1),
      [...body.teams, first!],
      [second!, second!, ...other],
      [{ ...first!, driverIds: first!.driverIds.slice(1) }, second!, ...other],
      [{ ...first!, driverIds: [...first!.driverIds, second!.driverIds[0]!] }, second!, ...other],
      [{ ...first!, driverIds: [second!.driverIds[0]!, first!.driverIds[1]!] }, second!, ...other],
      [
        { ...first!, driverIds: second!.driverIds },
        { ...second!, driverIds: first!.driverIds },
        ...other,
      ],
    ];
    for (const teams of invalid) {
      await server()
        .post('/api/cups')
        .send({ ...body, teams })
        .expect(400);
    }
    await database.team.update({ where: { id: first!.teamId }, data: { active: false } });
    await server().post('/api/cups').send(body).expect(400);
    await database.team.update({ where: { id: first!.teamId }, data: { active: true } });
    const driverId = first!.driverIds[0]!;
    await database.driver.update({ where: { id: driverId }, data: { active: false } });
    await server().post('/api/cups').send(body).expect(400);
    await database.driver.update({ where: { id: driverId }, data: { active: true } });
    expect((await getView()).cups).toHaveLength(8);
  });

  it('revalida la alineación pendiente al iniciar y conserva la inscripción activa y oficial', async () => {
    const original = await getView();
    const previous = last(original, 8);
    const body = cupInput(original);
    const participants = body.teams;
    await server().put(`/api/cups/${previous.id}`).send(body).expect(409);
    const { id } = (await server().post('/api/cups').send(body).expect(201)).body as { id: string };
    const driverId = participants[0]!.driverIds[0]!;
    const originalTeam = participants[0]!.teamId;
    const newTeam = participants[1]!.teamId;
    await server().put(`/api/catalog/lineup/${driverId}`).send({ teamId: newTeam }).expect(200);
    await server().post(`/api/cups/${id}/start`).expect(409);
    expect(last(await getView(), 9).entries).toContainEqual({ driverId, teamId: originalTeam });
    await server()
      .put(`/api/catalog/lineup/${driverId}`)
      .send({ teamId: originalTeam })
      .expect(200);
    await server().post(`/api/cups/${id}/start`).expect(200);
    await server()
      .post(`/api/cups/${id}/regenerate-calendar`)
      .send({ rounds: body.rounds })
      .expect(409);
    await server().put(`/api/catalog/lineup/${driverId}`).send({ teamId: newTeam }).expect(200);
    const view = await getView();
    expect(last(view, 9)).toMatchObject({ id, number: 9, status: 'IN_PROGRESS' });
    expect(last(view, 9).entries.find((entry) => entry.driverId === driverId)?.teamId).toBe(
      participants[0]!.teamId,
    );
    expect(last(view, 8).entries.find((entry) => entry.driverId === driverId)?.teamId).toBe(
      participants[0]!.teamId,
    );
    await server()
      .put(`/api/catalog/lineup/${driverId}`)
      .send({ teamId: originalTeam })
      .expect(200);
  });

  it('contabiliza posiciones compartidas y recompone reconocimientos al corregir o eliminar el resultado', async () => {
    const baseline = await getView();
    expect(baseline.raceTiesEnabled).toBe(true);
    const cup = last(baseline, 9);
    const race = cup.rounds[1]!.races.at(-1)!; // Speed Highway is the final race of Flame Cup.
    expect(baseline.tracks.find(({ id }) => id === race.trackId)?.name).toBe('Speed Highway');
    const [first, teammate] = cup.entries;
    const [other, otherTeammate] = cup.entries.filter(({ teamId }) => teamId !== first!.teamId);
    const a = first!.driverId;
    const b = teammate!.driverId;
    const c = other!.driverId;
    const d = otherTeammate!.driverId;
    const url = `/api/races/${race.id}/results`;
    const finish = (...groups: string[][]) => [
      ...groups,
      ...cup.entries
        .filter(({ driverId }) => !groups.flat().includes(driverId))
        .map(({ driverId }) => [driverId]),
    ];
    const official = finish([b, a], [c]);
    const saved = await server().put(url).send({ finishGroups: official }).expect(200);
    expect(saved.body).toEqual({
      id: race.id,
      availablePoints: 101,
      distributedPoints: 100,
      discardedPoints: 1,
    });
    const updated = async () => last(await getView(), 9);
    const state = await updated();
    expect(state.rounds[1]!.races.at(-1)).toMatchObject({
      discardedPoints: 1,
      results: expect.arrayContaining([
        { driverId: b, finishOrder: 1, position: 1, points: 21 },
        { driverId: a, finishOrder: 2, position: 1, points: 21 },
        { driverId: c, finishOrder: 3, position: 3, points: 15 },
      ]),
    });
    expect(state.rounds[1]!.winners.map(({ driverId }) => driverId)).toEqual([b, a]);
    expect(state.stats).toMatchObject({
      completedRaces: 1,
      driverWins: { [a]: 1, [b]: 1 },
      teamWins: { [first!.teamId]: 1 },
      driverRacePodiums: { [a]: 1, [b]: 1, [c]: 1 },
      doubles: { [first!.teamId]: 1 },
    });
    expect(state.standings.teams.find(({ id }) => id === first!.teamId)?.points).toBe(42);
    expect(state.standings.teams.reduce((sum, team) => sum + team.points, 0)).toBe(100);
    expect(state.cuts.filter(({ race }) => race !== null)).toHaveLength(1);
    const awards = async () => (await getView()).awards.filter(({ cupId }) => cupId === cup.id);
    for (const invalid of [
      { finishGroups: [[a, a], ...official.slice(1)] },
      { finishGroups: [[], ...official] },
      { finishGroups: official.slice(1) },
      { finishGroups: [['outsider', a], ...official.slice(1)] },
      { finishGroups: official, points: [25, 25] },
      { finishGroups: official, positions: [1, 1, 2] },
      { finishGroups: official, finishOrder: [-1] },
    ])
      await server().put(url).send(invalid).expect(400);
    expect(await updated()).toEqual(state);
    await server().put(url).send({ finishGroups: official }).expect(200);
    const recorded = await awards();
    expect(recorded.map(({ driverId }) => driverId)).toEqual([b, a]);
    expect(new Set(recorded.map(({ id }) => id)).size).toBe(2);

    await server()
      .put(url)
      .send({ finishGroups: finish([a, c]) })
      .expect(200);
    expect((await updated()).stats.teamWins).toEqual({ [first!.teamId]: 1, [other!.teamId]: 1 });
    expect((await updated()).stats.doubles).toEqual({});
    expect((await awards()).map(({ driverId }) => driverId)).toEqual([a, c]);
    await server()
      .put(url)
      .send({ finishGroups: finish([a], [b, c]) })
      .expect(200);
    expect((await updated()).stats.doubles).toEqual({});
    expect((await awards()).map(({ driverId }) => driverId)).toEqual([a]);
    await server()
      .put(url)
      .send({ finishGroups: finish([a, b, c]) })
      .expect(200);
    expect((await updated()).stats.doubles).toEqual({});
    expect((await updated()).stats.driverRacePodiums).toEqual({ [a]: 1, [b]: 1, [c]: 1 });
    await server()
      .put(url)
      .send({ finishGroups: finish([a], [c], [b, d]) })
      .expect(200);
    expect((await updated()).stats.driverRacePodiums).toEqual({ [a]: 1, [b]: 1, [c]: 1, [d]: 1 });

    await server().delete(url).expect(200);
    expect(await getView()).toEqual(baseline);
  });

  it('recalcula puntuación, progresión, victorias, dobletes, galardones y cierre con empate', async () => {
    let view = await getView();
    let cup: CupView = last(view, 9);
    const first = cup.rounds[0]!.races[0]!;
    const resultUrl = `/api/races/${first.id}/results`;
    const emblematic = cup.rounds[1]!.races.at(-1)!;
    const emblematicUrl = `/api/races/${emblematic.id}/results`;
    const order = cup.entries.map(({ driverId }) => driverId);
    const [leader, second] = order;
    const alternated = [second!, leader!, ...order.slice(2)];
    const separated = [leader!, order[2]!, second!, ...order.slice(3)];
    expect(cup.cuts).toEqual([]);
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
    expect(cup.cuts.map(({ round, race, partial }) => [round, race, partial])).toEqual([
      [1, 1, undefined],
      [1, null, true],
    ]);
    expect(Object.values(cup.stats.doubles)).toEqual([1]);
    expect(view.awards.filter((award) => award.cupId === cup.id)).toEqual([]);
    await server().put(resultUrl).send({ driverIds: separated }).expect(200);
    expect(Object.values(last(await getView(), 9).stats.doubles)).toEqual([]);
    await server().put(emblematicUrl).send({ driverIds: order }).expect(200);
    expect(
      (await getView()).awards
        .filter((award) => award.cupId === cup.id)
        .map((award) => award.driverId),
    ).toEqual([leader]);
    await server().put(emblematicUrl).send({ driverIds: alternated }).expect(200);
    expect(
      (await getView()).awards
        .filter((award) => award.cupId === cup.id)
        .map((award) => award.driverId),
    ).toEqual([second]);
    await server().delete(emblematicUrl).expect(200);
    await server().delete(resultUrl).expect(200);
    view = await getView();
    expect(last(view, 9).stats.completedRaces).toBe(0);
    expect(last(view, 9).cuts).toEqual([]);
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
      cup.cuts.filter(({ race }) => race === null).map(({ round, partial }) => [round, partial]),
    ).toEqual([
      [1, false],
      [2, false],
      [3, false],
      [4, false],
      [5, false],
    ]);
    expect(
      cup.standings.drivers
        .slice(0, 2)
        .map(({ position, points, tied }) => [position, points, tied]),
    ).toEqual([
      [1, 516, true],
      [1, 516, true],
    ]);
    expect(view.awards.filter((award) => award.cupId === cup.id)).toHaveLength(3);
    const warning = await server()
      .post(`/api/cups/${cup.id}/finish`)
      .send({ confirmTies: false })
      .expect(409);
    expect(warning.body.error.code).toBe('PODIUM_TIE');
    await server().post(`/api/cups/${cup.id}/finish`).send({ confirmTies: true }).expect(200);
    expect(last(await getView(), 9).status).toBe('FINISHED');
    await server().delete(resultUrl).expect(409);
  });

  it('protege el archivo oficial, exige confirmación reforzada y respalda antes de eliminar', async () => {
    const before = await getView();
    const archived = last(before, 8);
    const cup = last(before, 9);
    await server()
      .delete(`/api/cups/${archived.id}`)
      .send({ name: archived.name, confirmFinished: true })
      .expect(403);
    await server()
      .delete(`/api/cups/${cup.id}`)
      .send({ name: 'copa 9', confirmFinished: true })
      .expect(400);
    await server().delete(`/api/cups/${cup.id}`).send({ name: cup.name }).expect(409);
    expect(await backupFiles()).toEqual([]);
    await request(createApp(database, file))
      .delete(`/api/cups/${cup.id}`)
      .send({ name: cup.name, confirmFinished: true })
      .expect(500);
    expect(last(await getView(), 9)).toEqual(cup);
    await server()
      .delete(`/api/cups/${cup.id}`)
      .send({ name: cup.name, confirmFinished: true })
      .expect(200);
    const backups = await backupFiles();
    expect(backups).toHaveLength(1);
    const snapshot = new DatabaseSync(join(directory, backups[0]!), { readOnly: true });
    try {
      expect(
        snapshot.prepare('SELECT COUNT(*) AS count FROM "Result" WHERE "cupId" = ?').get(cup.id),
      ).toMatchObject({ count: 336 });
    } finally {
      snapshot.close();
    }
    const after = await getView();
    expect(after.cups).toEqual(before.cups.filter(({ id }) => id !== cup.id));
    expect(after.teams).toEqual(before.teams);
    expect(after.drivers).toEqual(before.drivers);
    expect(after.tracks).toEqual(before.tracks);
    expect(after.gameCups).toEqual(before.gameCups);
    expect(after.awards).toEqual(before.awards.filter(({ cupId }) => cupId !== cup.id));
    expect(await database.$queryRawUnsafe('PRAGMA foreign_key_check')).toEqual([]);
  });

  it('reutiliza el número y la rotación tras eliminar una Copa activa y conserva números posteriores', async () => {
    const view = await getView();
    const body = cupInput(view);
    const active = (await server().post('/api/cups').send(body).expect(201)).body as {
      id: string;
      number: number;
    };
    expect(active.number).toBe(9);
    await server().post(`/api/cups/${active.id}/start`).expect(200);
    const cup = last(await getView(), 9);
    expect(cup.stats.totalRaces).toBe(24);
    await server()
      .put(`/api/races/${cup.rounds[0]!.races[0]!.id}/results`)
      .send({ driverIds: cup.entries.map(({ driverId }) => driverId) })
      .expect(200);
    await server().delete(`/api/cups/${active.id}`).send({ name: body.name }).expect(200);
    const next = await getView();
    expect(next.nextCup).toEqual(view.nextCup);
    expect(next.cups.some(({ status }) => status === 'IN_PROGRESS')).toBe(false);
    expect(next.awards).toEqual(view.awards);
    const replacement = (await server().post('/api/cups').send(cupInput(next)).expect(201))
      .body as typeof active;
    expect(replacement).toEqual({ id: expect.not.stringMatching(active.id), number: 9 });
    const later = (
      await server()
        .post('/api/cups')
        .send(cupInput(await getView(), 'Copa 10'))
        .expect(201)
    ).body as typeof active;
    await server().delete(`/api/cups/${replacement.id}`).send({ name: body.name }).expect(200);
    expect(last(await getView(), 10)).toMatchObject(later);
    expect((await getView()).nextCup.number).toBe(11);
    await server().delete(`/api/cups/${later.id}`).send({ name: 'Copa 10' }).expect(200);
    expect((await getView()).nextCup).toEqual(view.nextCup);
  });
});

describe('Administración de circuitos emblemáticos', () => {
  it('sirve las diez imágenes del catálogo desde las pistas existentes', async () => {
    const view = await getView();
    const tracks = view.emblematicTracks!;
    expect(tracks).toHaveLength(10);
    expect(new Set(tracks.map(({ id }) => id)).size).toBe(10);
    expect(tracks.find(({ id }) => id === 'RR_AzureAxiom')?.name).toBe('Azure Axiom');
    expect(view.tracks.find(({ id }) => id === 'RR_AzureAxiom')?.name).toBe('Azure Axiom Zone');
    for (const track of tracks)
      await server()
        .get(track.imagePath!)
        .expect(200)
        .expect('Content-Type', /image\/png/);
  });

  it('valida imagen y recuperación, reconcilia P1 compartidos y audita correcciones y retiros', async () => {
    const created = await server()
      .post('/api/cups')
      .send(cupInput(await getView()))
      .expect(201);
    const cup = last(await getView(), 9);
    await server().post(`/api/cups/${created.body.id}/start`).expect(200);
    const race = cup.rounds[0]!.races[0]!;
    const otherRace = cup.rounds[0]!.races[1]!;
    const [a, b, c, ...remaining] = cup.entries.map(({ driverId }) => driverId);
    const results = `/api/races/${race.id}/results`;
    const path = `/api/tracks/emblematic/${race.trackId}`;
    const awards = `${path}/awards`;
    const groups = [[a, b], [c], ...remaining.map((id) => [id])];
    const readAwards = async () => (await server().get(awards).expect(200)).body as AwardManagement;
    const upload = async (filename: string) => ({
      filename,
      base64: (
        await readFile(new URL(`../../assets/tracks/${filename}`, import.meta.url))
      ).toString('base64'),
    });
    const image = await upload('RR_CityEscape_PICTURE.png');
    const settings = {
      displayName: 'Circuito de prueba',
      active: true,
      sortOrder: 80,
      recover: true,
      image,
    };

    await server().put(results).send({ finishGroups: groups }).expect(200);
    const preview = (await server().get(`${path}/recovery`).expect(200))
      .body as RecoverableWinner[];
    expect(preview.map(({ driverId, willAdd }) => [driverId, willAdd])).toEqual(
      expect.arrayContaining([
        [a, true],
        [b, true],
      ]),
    );
    const before = last(await getView(), 9);
    for (const invalid of [
      { ...image, filename: '../imagen.png' },
      { ...image, filename: 'otro.webp' },
      { filename: 'archivo.png', base64: Buffer.from('<svg/>').toString('base64') },
      { ...image, base64: image.base64.slice(0, 32) },
    ])
      await server()
        .post(path)
        .send({ ...settings, image: invalid })
        .expect(400);
    await server().post(path).send(settings).expect(201);
    await server().post(path).send(settings).expect(409);
    expect(last(await getView(), 9)).toEqual(before);
    const imageUrl = (await getView()).emblematicTracks?.find(
      ({ id }) => id === race.trackId,
    )?.imagePath;
    expect(imageUrl).toMatch(/^\/api\/track-images\/[a-f0-9]{64}$/);
    await server()
      .get(imageUrl!)
      .expect(200)
      .expect('Content-Type', /image\/png/);
    const replacement = await upload('RR_DeathEgg_PICTURE.png');
    await server()
      .put(path)
      .send({ ...settings, image: replacement })
      .expect(200);
    const newUrl = (await getView()).emblematicTracks?.find(
      ({ id }) => id === race.trackId,
    )?.imagePath;
    expect(newUrl).not.toBe(imageUrl);
    await request(createApp(database)).get(newUrl!).expect(200);
    await server().get(imageUrl!).expect(200);
    const automatic = (await readAwards()).awards.find(({ driverId }) => driverId === a)!;
    expect(automatic).toMatchObject({ origin: 'AUTOMATIC', raceId: race.id, cupId: cup.id });
    expect((await readAwards()).awards.map(({ driverId }) => driverId)).toEqual([a, b]);
    const autoPath = `${awards}/${encodeURIComponent(automatic.id)}`;
    const correction = {
      driverId: c,
      cupId: cup.id,
      raceId: race.id,
      note: 'Corrección documentada de prueba',
      acknowledgeMismatch: true,
    };
    await server()
      .post(awards)
      .send({ ...correction, raceId: otherRace.id })
      .expect(400);
    await server()
      .post(awards)
      .send({ ...correction, driverId: a })
      .expect(409);
    await server()
      .put(autoPath)
      .send({ ...correction, acknowledgeMismatch: false })
      .expect(409);
    await server().put(autoPath).send(correction).expect(200);
    await server().put(results).send({ finishGroups: groups }).expect(200);
    expect((await readAwards()).awards).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ driverId: c, origin: 'CORRECTION', canRestore: true }),
      ]),
    );
    expect(last(await getView(), 9)).toEqual(before);
    await server().post(`${autoPath}/void`).send({ note: 'Anulación comprobada' }).expect(200);
    await server().put(results).send({ finishGroups: groups }).expect(200);
    expect(
      (await getView()).awards
        .filter(({ raceId }) => raceId === race.id)
        .map(({ driverId }) => driverId),
    ).toEqual([b]);
    await server().post(`${autoPath}/restore`).send({ note: 'Restaurar P1 oficial' }).expect(200);
    expect((await readAwards()).awards.map(({ driverId }) => driverId)).toEqual([a, b]);

    const manual = await server()
      .post(awards)
      .send({ ...correction, raceId: null, cupId: null, note: 'Acta histórica de prueba' })
      .expect(201);
    const manualPath = `${awards}/${encodeURIComponent(manual.body.id)}`;
    await server().post(`${manualPath}/void`).send({ note: 'Verificar el acta' }).expect(200);
    await server().post(`${manualPath}/restore`).send({ note: 'Acta verificada' }).expect(200);
    await server()
      .put(path)
      .send({ ...settings, active: false, image: undefined })
      .expect(200);
    expect((await getView()).tracks.find(({ id }) => id === race.trackId)?.isEmblematic).toBe(
      false,
    );
    expect((await readAwards()).awards.filter(({ raceId }) => raceId === race.id)).toHaveLength(2);
    await server().put(autoPath).send(correction).expect(200);
    await server().delete(results).expect(200);
    await server()
      .put(results)
      .send({ driverIds: [b, a, c, ...remaining] })
      .expect(200);
    expect((await readAwards()).awards.filter(({ raceId }) => raceId === race.id)).toEqual([
      expect.objectContaining({ driverId: c, origin: 'CORRECTION', canRestore: false }),
    ]);
    await server()
      .put(path)
      .send({ ...settings, image: undefined })
      .expect(200);
    const after = await readAwards();
    expect(after.awards).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ driverId: b, origin: 'AUTOMATIC' }),
        expect.objectContaining({ driverId: c, origin: 'MANUAL', cupId: null }),
      ]),
    );
    expect(after.history).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'CORRECT',
          note: correction.note,
          before: expect.objectContaining({ driverId: a }),
          after: expect.objectContaining({ driverId: c }),
        }),
        expect.objectContaining({ action: 'VOID', note: 'Anulación comprobada' }),
        expect.objectContaining({ action: 'RESTORE', note: 'Restaurar P1 oficial' }),
      ]),
    );
    expect(await database.historicalAward.count()).toBe(5);
  });
});
