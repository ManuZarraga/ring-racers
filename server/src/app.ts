import { fileURLToPath } from 'node:url';
import type { PrismaClient } from './generated/prisma/client.js';
import express from 'express';
import { handleError, notFound } from './middlewares/errors.js';
import { createApiRouter } from './routes/api.js';

const assetDirectory = fileURLToPath(new URL('../../assets/', import.meta.url));

export function createApp(database: PrismaClient) {
  const app = express();
  app.disable('x-powered-by');
  app.use('/assets', express.static(assetDirectory, { index: false }));
  app.use('/api', createApiRouter(database));
  app.use(notFound);
  app.use(handleError);
  return app;
}
