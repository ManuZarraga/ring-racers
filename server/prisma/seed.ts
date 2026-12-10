import { database } from '../src/config/database.js';
import { seedCompetitionCatalog } from '../src/services/competition/catalog.js';
import { seedDriverAssets } from '../src/services/seed-driver-assets.js';
import { seedFoundation } from '../src/services/seed-foundation.js';

try {
  await seedFoundation(database);
  await seedDriverAssets(database);
  await seedCompetitionCatalog(database);
} finally {
  await database.$disconnect();
}
