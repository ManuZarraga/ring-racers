import type { PrismaClient } from '../generated/prisma/client.js';
import { Router } from 'express';
import { dashboardSchema, emblematicTracksSchema, healthSchema } from '@ring-racers/shared';
import { findActiveCup, listEmblematicTracks } from '../repositories/championship.js';

export function createApiRouter(database: PrismaClient) {
  const router = Router();

  router.get('/health', async (_request, response) => {
    await database.$queryRaw`SELECT 1 FROM "Cup" LIMIT 1`;
    response.json(healthSchema.parse({ status: 'ok' }));
  });

  router.get('/dashboard', async (_request, response) => {
    const activeCup = await findActiveCup(database);
    response.json(dashboardSchema.parse({ activeCup }));
  });

  router.get('/tracks/emblematic', async (_request, response) => {
    const tracks = await listEmblematicTracks(database);
    response.json(emblematicTracksSchema.parse(tracks));
  });

  return router;
}
