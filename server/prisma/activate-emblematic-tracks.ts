import { database } from '../src/config/database.js';
import { activateDefaultTracks } from '../src/services/emblematic/default-tracks.js';

try {
  const apply = process.argv.includes('--apply');
  const report = await activateDefaultTracks(database, apply);
  console.log(JSON.stringify(report, null, 2));
} finally {
  await database.$disconnect();
}
