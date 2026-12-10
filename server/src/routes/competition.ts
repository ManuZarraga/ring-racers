import { Router } from 'express';
import {
  calendarInput,
  catalogInput,
  catalogKind,
  cupInput,
  deleteCupInput,
  finishInput,
  lineupInput,
  resultInput,
} from '@ring-racers/shared';
import type { PrismaClient } from '../generated/prisma/client.js';
import { regenerateCupCalendar } from '../services/competition/cup-calendar.js';
import { deleteCup } from '../services/competition/delete-cup.js';
import { saveCatalog, setLineup } from '../services/competition/manage-catalog.js';
import { finishCup, saveCup, startCup } from '../services/competition/manage-cups.js';
import { removeResults, saveResults } from '../services/competition/manage-results.js';
import { getCompetition } from '../services/competition/view.js';

export function createCompetitionRouter(database: PrismaClient, backupDirectory?: string) {
  const router = Router();
  router.get('/competition', async (_request, response) => {
    response.json(await getCompetition(database));
  });
  router.post('/cups', async (request, response) => {
    response.status(201).json(await saveCup(database, cupInput.parse(request.body)));
  });
  router.put('/cups/:id', async (request, response) => {
    response.json(await saveCup(database, cupInput.parse(request.body), request.params.id));
  });
  router.delete('/cups/:id', async (request, response) => {
    response.json(
      await deleteCup(
        database,
        request.params.id,
        deleteCupInput.parse(request.body),
        backupDirectory,
      ),
    );
  });
  router.post('/cups/:id/start', async (request, response) => {
    response.json(await startCup(database, request.params.id));
  });
  router.post('/cups/:id/regenerate-calendar', async (request, response) => {
    const { rounds } = calendarInput.parse(request.body);
    response.json(
      await regenerateCupCalendar(database, request.params.id, rounds, backupDirectory),
    );
  });
  router.post('/cups/:id/finish', async (request, response) => {
    response.json(
      await finishCup(database, request.params.id, finishInput.parse(request.body).confirmTies),
    );
  });
  router.put('/races/:id/results', async (request, response) => {
    response.json(
      await saveResults(database, request.params.id, resultInput.parse(request.body).driverIds),
    );
  });
  router.delete('/races/:id/results', async (request, response) => {
    response.json(await removeResults(database, request.params.id));
  });
  router.put('/catalog/lineup/:id', async (request, response) => {
    response.json(
      await setLineup(database, request.params.id, lineupInput.parse(request.body).teamId),
    );
  });
  router.post('/catalog/:kind', async (request, response) => {
    const { id } = await saveCatalog(
      database,
      catalogKind.parse(request.params.kind),
      catalogInput.parse(request.body),
    );
    response.json({ id });
  });
  return router;
}
