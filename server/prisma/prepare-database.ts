import { database } from '../src/config/database.js';

try {
  await database.$queryRaw`SELECT 1`;
} finally {
  await database.$disconnect();
}
