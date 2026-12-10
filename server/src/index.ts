import { createApp } from './app.js';
import { database } from './config/database.js';
import { env } from './config/env.js';

await database.$connect();

const server = createApp(database).listen(env.PORT, '127.0.0.1', () => {
  console.log(`API disponible en http://127.0.0.1:${env.PORT}/api`);
});

function stop() {
  server.close(() => {
    void database.$disconnect();
  });
}

process.once('SIGINT', stop);
process.once('SIGTERM', stop);
