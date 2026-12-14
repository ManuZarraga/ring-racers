import type { PrismaClient } from '../generated/prisma/client.js';
import { Router } from 'express';
import {
  dashboardSchema,
  driversSchema,
  emblematicTracksSchema,
  healthSchema,
} from '@ring-racers/shared';
import { findActiveCup, listEmblematicTracks } from '../repositories/championship.js';
import { listDrivers } from '../repositories/drivers.js';
import { createCompetitionRouter } from './competition.js';
import { createEmblematicRouter } from './emblematic.js';

export function createApiRouter(database: PrismaClient, backupDirectory?: string) {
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

  router.get('/drivers', async (_request, response) => {
    response.json(driversSchema.parse(await listDrivers(database)));
  });

  return router.use(
    createEmblematicRouter(database),
    createCompetitionRouter(database, backupDirectory),
  );
}
