import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';

const numbered = z.number().int().positive();
const points = z.number().int().nonnegative();
const text = z.string().min(1);
const standing = z.object({ name: text, points, position: numbered, source: text });

const schema = z.object({
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  issues: z.array(text),
  awards: z.array(z.object({ track: text, driver: text, source: text })).length(5),
  cups: z
    .array(
      z.object({
        number: numbered,
        rounds: z
          .array(
            z.object({
              name: text,
              rawName: text,
              source: text,
              winners: z.array(z.object({ raceNumber: numbered, driver: text, source: text })),
            }),
          )
          .length(5),
        drivers: z
          .array(
            standing.extend({
              literal: text,
              team: text,
              scores: z.array(z.object({ points, source: text })).length(5),
            }),
          )
          .length(14),
        teams: z.array(standing.extend({ logoSource: text })).length(7),
        doubleFinishes: z.array(z.object({ team: text, sources: z.array(text).min(1) })),
      }),
    )
    .length(8),
});

export type HistoryManifest = z.infer<typeof schema>;

export async function readHistoryManifest() {
  const [raw, excel] = await Promise.all([
    readFile(new URL('./history-manifest.json', import.meta.url), 'utf8'),
    readFile(new URL('../../reference/Campeonato Ring Racers (2).xlsx', import.meta.url)),
  ]);
  const manifest = schema.parse(JSON.parse(raw));
  const sha256 = createHash('sha256').update(excel).digest('hex');
  assert.equal(
    sha256,
    manifest.sha256,
    'El Excel cambió. Vuelve a extraer y revisar el manifiesto.',
  );
  assert.deepEqual(
    manifest.cups.map(({ number }) => number),
    [1, 2, 3, 4, 5, 6, 7, 8],
  );
  for (const cup of manifest.cups) {
    const label = `Copa ${cup.number}`;
    const driverIds = new Set(cup.drivers.map(({ name }) => name));
    const teamIds = new Set(cup.teams.map(({ name }) => name));
    assert.equal(driverIds.size, 14, label);
    assert.equal(teamIds.size, 7, label);
    for (const driver of cup.drivers) {
      assert(teamIds.has(driver.team), label);
      assert.equal(
        driver.scores.reduce((sum, score) => sum + score.points, 0),
        driver.points,
        driver.source,
      );
    }
    for (const team of cup.teams) {
      const drivers = cup.drivers.filter((driver) => driver.team === team.name);
      assert.equal(drivers.length, 2, team.logoSource);
      assert.equal(
        drivers.reduce((sum, driver) => sum + driver.points, 0),
        team.points,
        team.source,
      );
    }
    for (const round of cup.rounds) {
      assert.equal(
        new Set(round.winners.map(({ raceNumber }) => raceNumber)).size,
        round.winners.length,
        round.source,
      );
      assert(
        round.winners.every(({ driver }) => driverIds.has(driver)),
        round.source,
      );
    }
    assert(
      cup.doubleFinishes.every(({ team }) => teamIds.has(team)),
      label,
    );
  }
  return manifest;
}

export function summarizeImport(manifest: HistoryManifest) {
  return manifest.cups.map(({ number, teams, drivers, rounds, doubleFinishes }) => ({
    number,
    teams: teams.length,
    drivers: drivers.length,
    rounds: rounds.length,
    scores: drivers.reduce((sum, driver) => sum + driver.scores.length, 0),
    points: drivers.reduce((sum, driver) => sum + driver.points, 0),
    winners: rounds.map((round) => round.winners.length).join(', '),
    doubles: doubleFinishes.reduce((sum, team) => sum + team.sources.length, 0),
  }));
}
