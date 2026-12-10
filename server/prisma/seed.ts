import { database } from '../src/config/database.js';
import { seedCompetitionCatalog } from '../src/services/competition/catalog.js';
import { repairEmptyPendingCalendars } from '../src/services/competition/cup-calendar.js';
import { seedDriverAssets } from '../src/services/seed-driver-assets.js';
import { seedFoundation } from '../src/services/seed-foundation.js';

try {
  await seedFoundation(database);
  await seedDriverAssets(database);
  await seedCompetitionCatalog(database);
  const repaired = await repairEmptyPendingCalendars(database);
  if (repaired.length)
    console.log(`Calendarios de Copas pendientes completados: ${repaired.join(', ')}.`);
} finally {
  await database.$disconnect();
}
