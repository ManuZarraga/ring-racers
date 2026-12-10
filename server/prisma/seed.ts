import { database } from '../src/config/database.js';
import { seedFoundation } from '../src/services/seed-foundation.js';

try {
  await seedFoundation(database);
} finally {
  await database.$disconnect();
}
