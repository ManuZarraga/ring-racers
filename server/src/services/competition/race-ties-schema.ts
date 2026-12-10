import type { Prisma } from '../../generated/prisma/client.js';

export async function hasRaceTieSchema(db: Prisma.TransactionClient) {
  const [row] = await db.$queryRaw<{ name: string }[]>`
    SELECT name FROM pragma_table_info('Result') WHERE name = 'finishOrder'
  `;
  return Boolean(row);
}
