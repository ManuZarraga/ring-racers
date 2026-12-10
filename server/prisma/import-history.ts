import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { officialTeams, rotation } from '../src/services/competition/catalog.js';
import { readDriverAssetCatalog } from '../src/services/driver-asset-catalog.js';
import { emblematicTracks } from '../src/services/seed-foundation.js';
import { readHistoryManifest, summarizeImport } from './history-manifest.js';
import type { HistoryManifest } from './history-manifest.js';

export async function importHistorical(database: PrismaClient, manifest: HistoryManifest) {
  const driverKeys = new Map(
    (await readDriverAssetCatalog()).map(({ name, slug }) => [name, slug]),
  );
  const teamKeys = new Map<string, string>(officialTeams.map(([name, key]) => [name, key]));
  const trackKeys = new Map(emblematicTracks.map(({ name, catalogKey }) => [name, catalogKey]));

  return database.$transaction(
    async (transaction) => {
      const scoring = await transaction.scoringSystem.findUniqueOrThrow({
        where: { code: 'ring-racers-v1' },
      });
      const [drivers, teams, gameCups] = await Promise.all([
        transaction.driver.findMany(),
        transaction.team.findMany(),
        transaction.gameCup.findMany(),
      ]);
      function driverId(name: string) {
        const id = drivers.find((driver) => driver.catalogKey === driverKeys.get(name))?.id;
        assert(id, `Piloto histórico fuera del catálogo: ${name}.`);
        return id;
      }
      function teamId(name: string) {
        const id = teams.find((team) => team.catalogKey === teamKeys.get(name))?.id;
        assert(id, `Escudería histórica fuera del catálogo: ${name}.`);
        return id;
      }

      const inserted: number[] = [];
      const skipped: number[] = [];
      for (const edition of manifest.cups) {
        const existing = await transaction.cup.findUnique({ where: { number: edition.number } });
        if (existing) {
          assert.equal(
            existing.archiveSource,
            manifest.sha256,
            `La Copa ${edition.number} ya está ocupada por otro registro.`,
          );
          skipped.push(edition.number);
          continue;
        }
        const { id: cupId } = await transaction.cup.create({
          data: {
            number: edition.number,
            name: `Copa ${edition.number}`,
            status: 'FINISHED',
            standingsSource: 'OFFICIAL_ARCHIVE',
            archiveSource: manifest.sha256,
            scoringSystemId: scoring.id,
          },
        });
        await transaction.cupTeam.createMany({
          data: edition.teams.map((team) => ({
            cupId,
            teamId: teamId(team.name),
            recordedName: team.name,
          })),
        });
        await transaction.cupEntry.createMany({
          data: edition.drivers.map((pilot) => ({
            cupId,
            driverId: driverId(pilot.name),
            teamId: teamId(pilot.team),
            recordedName: pilot.literal,
          })),
        });
        await transaction.round.createMany({
          data: edition.rounds.map((round, index) => ({
            cupId,
            number: index + 1,
            name: round.name,
            gameCupId: gameCups.find(
              (item) => item.rotationOrder === rotation.flat().indexOf(round.name) + 1,
            )?.id,
          })),
        });
        await transaction.historicalDriverStanding.createMany({
          data: edition.drivers.map(({ name, position, points, source }) => ({
            cupId,
            driverId: driverId(name),
            position,
            points,
            source,
          })),
        });
        await transaction.historicalTeamStanding.createMany({
          data: edition.teams.map(({ name, position, points, source }) => ({
            cupId,
            teamId: teamId(name),
            position,
            points,
            source,
          })),
        });
        await transaction.historicalRoundScore.createMany({
          data: edition.drivers.flatMap((pilot) =>
            pilot.scores.map(({ points, source }, index) => ({
              cupId,
              roundNumber: index + 1,
              driverId: driverId(pilot.name),
              points,
              source,
            })),
          ),
        });
        await transaction.historicalRaceWinner.createMany({
          data: edition.rounds.flatMap((round, index) =>
            round.winners.map(({ raceNumber, driver, source }) => ({
              cupId,
              roundNumber: index + 1,
              raceNumber,
              driverId: driverId(driver),
              sourceKey: source,
            })),
          ),
        });
        await transaction.historicalTeamDoubleFinish.createMany({
          data: edition.doubleFinishes.map(({ team, sources }) => ({
            cupId,
            teamId: teamId(team),
            quantity: sources.length,
            source: sources.join(', '),
          })),
        });
        inserted.push(edition.number);
      }

      for (const { track, driver, source } of manifest.awards) {
        const circuit = await transaction.track.findUniqueOrThrow({
          where: { catalogKey: trackKeys.get(track) },
        });
        assert(circuit.awardTypeId, `El circuito ${track} requiere un tipo de galardón.`);
        await transaction.historicalAward.upsert({
          where: { sourceKey: source },
          create: {
            sourceKey: source,
            driverId: driverId(driver),
            awardTypeId: circuit.awardTypeId,
          },
          update: {},
        });
      }
      return { inserted, skipped };
    },
    { timeout: 45_000 },
  );
}

async function run() {
  const manifest = await readHistoryManifest();
  console.table(summarizeImport(manifest));
  console.log(JSON.stringify({ awards: manifest.awards.length, issues: manifest.issues }, null, 2));
  if (!process.argv.includes('--apply')) return;

  const { database } = await import('../src/config/database.js');
  try {
    const folder = new URL('../../backups/', import.meta.url);
    await mkdir(folder, { recursive: true });
    const file = fileURLToPath(
      new URL(`before-history-${new Date().toISOString().replace(/[:.]/g, '-')}.db`, folder),
    );
    await database.$executeRaw`VACUUM INTO ${file}`;
    console.log(`Copia SQLite: ${file}`);
    console.log(await importHistorical(database, manifest));
  } finally {
    await database.$disconnect();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await run();
