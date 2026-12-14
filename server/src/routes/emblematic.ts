import { Router } from 'express';
import { awardInput, awardNoteInput, emblematicTrackInput } from '@ring-racers/shared';
import type { PrismaClient } from '../generated/prisma/client.js';
import { verify } from '../services/competition/errors.js';
import { getAwardManagement } from '../services/emblematic/award-view.js';
import { requireEmblematicSchema } from '../services/emblematic/catalog.js';
import { changeAwardStatus, saveAward } from '../services/emblematic/manage-awards.js';
import { previewRecovery, saveEmblematicTrack } from '../services/emblematic/manage-tracks.js';

export function createEmblematicRouter(database: PrismaClient) {
  const router = Router();
  router.use(
    ['/tracks/emblematic/:trackId', '/track-images/:id'],
    async (_request, _response, next) => {
      await requireEmblematicSchema(database);
      next();
    },
  );
  router.get('/tracks/emblematic/:trackId/recovery', async (request, response) => {
    response.json(await database.$transaction((tx) => previewRecovery(tx, request.params.trackId)));
  });
  router.post('/tracks/emblematic/:trackId', async (request, response) => {
    response
      .status(201)
      .json(
        await saveEmblematicTrack(
          database,
          request.params.trackId,
          emblematicTrackInput.parse(request.body),
          true,
        ),
      );
  });
  router.put('/tracks/emblematic/:trackId', async (request, response) => {
    response.json(
      await saveEmblematicTrack(
        database,
        request.params.trackId,
        emblematicTrackInput.parse(request.body),
        false,
      ),
    );
  });
  const awards = '/tracks/emblematic/:trackId/awards';
  router.get(awards, async (request, response) => {
    const trackId = request.params.trackId;
    response.json(
      await database.$transaction(async (tx) => {
        verify(
          await tx.emblematicTrack.findUnique({ where: { trackId } }),
          'Circuito emblemático inexistente.',
          404,
        );
        return getAwardManagement(tx, trackId);
      }),
    );
  });
  router.post(awards, async (request, response) => {
    response
      .status(201)
      .json(await saveAward(database, request.params.trackId, awardInput.parse(request.body)));
  });
  router.put(`${awards}/:id`, async (request, response) => {
    response.json(
      await saveAward(
        database,
        request.params.trackId,
        awardInput.parse(request.body),
        request.params.id,
      ),
    );
  });
  router.post(`${awards}/:id/void`, async (request, response) => {
    response.json(
      await changeAwardStatus(
        database,
        request.params.trackId,
        request.params.id,
        awardNoteInput.parse(request.body).note,
        false,
      ),
    );
  });
  router.post(`${awards}/:id/restore`, async (request, response) => {
    response.json(
      await changeAwardStatus(
        database,
        request.params.trackId,
        request.params.id,
        awardNoteInput.parse(request.body).note,
        true,
      ),
    );
  });
  router.get('/track-images/:id', async (request, response) => {
    const id = request.params.id;
    verify(/^[a-f0-9]{64}$/.test(id), 'Imagen inexistente.', 404);
    const image = await database.trackImage.findUnique({ where: { id } });
    verify(image, 'Imagen inexistente.', 404);
    response.set({
      'Content-Type': image.mimeType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    response.send(Buffer.from(image.contents));
  });
  return router;
}
