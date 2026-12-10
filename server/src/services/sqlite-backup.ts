import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PrismaClient } from '../generated/prisma/client.js';

const defaultBackupDirectory = fileURLToPath(new URL('../../../backups/', import.meta.url));

export async function backUpSqlite(
  database: PrismaClient,
  reason: string,
  directory = defaultBackupDirectory,
) {
  const folder = resolve(directory);
  await mkdir(folder, { recursive: true });
  const time = new Date().toISOString().replace(/[:.]/g, '-');
  const file = join(folder, `${reason}-${time}-${randomUUID()}.db`);
  await database.$executeRaw`VACUUM INTO ${file}`;
  return file;
}
