import { readdir, readFile } from 'node:fs/promises';
import type { DatabaseSync } from 'node:sqlite';

export async function applyMigrations(sqlite: DatabaseSync, afterInitial?: () => void) {
  const root = new URL('../prisma/migrations/', import.meta.url);
  const entries = await readdir(root, { withFileTypes: true });
  const migrations = entries
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name)
    .sort();
  for (const [index, name] of migrations.entries()) {
    sqlite.exec(await readFile(new URL(`${name}/migration.sql`, root), 'utf8'));
    if (index === 0) afterInitial?.();
  }
}
