import type { PrismaClient } from './generated/prisma/client.js';
import express from 'express';
import { assetDirectory } from './config/assets.js';
import { handleError, notFound } from './middlewares/errors.js';
import { createApiRouter } from './routes/api.js';

export function createApp(database: PrismaClient) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use('/assets', express.static(assetDirectory, { index: false }));
  app.use('/api', createApiRouter(database));
  app.use(notFound);
  app.use(handleError);
  return app;
}
