import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import type { PrismaClient } from '../../generated/prisma/client.js';

const manifestSchema = z.object({
  cups: z.array(
    z.object({
      key: z.string().min(1),
      name: z.string().min(1),
      header: z.string().regex(/^[A-Za-z]+Cup_Header\.png$/),
      tracks: z
        .array(
          z.object({
            mapId: z.string().regex(/^RR_[A-Za-z0-9]+$/),
            name: z.string().min(1),
            position: z.number().int().positive(),
            mode: z.literal('Race'),
            existingCatalogKey: z.string().optional(),
            imagePath: z.string().optional(),
          }),
        )
        .min(1),
    }),
  ),
});

export async function seedGameCupCatalog(database: PrismaClient, orderedNames: string[]) {
  const file = new URL('../../../prisma/game-cups-manifest.json', import.meta.url);
  const { cups } = manifestSchema.parse(JSON.parse(await readFile(file, 'utf8')));
  const cupKeys = new Set(cups.map(({ key }) => key));
  const trackIds = cups.flatMap(({ tracks }) => tracks.map(({ mapId }) => mapId));
  if (
    cups.length !== orderedNames.length ||
    cupKeys.size !== cups.length ||
    cups.some(
      (cup, index) =>
        cup.name !== orderedNames[index] ||
        cup.tracks.some((track, slot) => track.position !== slot + 1),
    ) ||
    new Set(trackIds).size !== trackIds.length
  )
    throw new Error('El manifiesto de Cups no coincide con la rotación o el orden de carreras.');

  await database.$transaction(
    async (tx) => {
      for (const [index, cup] of cups.entries()) {
        const rotationOrder = index + 1;
        const matches = await tx.gameCup.findMany({
          where: { OR: [{ catalogKey: cup.key }, { rotationOrder }, { name: cup.name }] },
        });
        if (matches.length > 1) throw new Error(`Identidad de Cup ambigua: ${cup.name}`);
        const headerPath = `/assets/cups/headers/${cup.header}`;
        const stored = matches[0];
        const data = { catalogKey: cup.key, rotationOrder, headerPath };
        const gameCup = stored
          ? stored.catalogKey === cup.key &&
            stored.rotationOrder === rotationOrder &&
            stored.headerPath === headerPath
            ? stored
            : await tx.gameCup.update({ where: { id: stored.id }, data })
          : await tx.gameCup.create({ data: { ...data, id: cup.key, name: cup.name } });

        const links = [];
        for (const { mapId, name, position, existingCatalogKey, imagePath } of cup.tracks) {
          const identities = await tx.track.findMany({
            where: {
              OR: [
                { mapId },
                { name },
                ...(existingCatalogKey ? [{ catalogKey: existingCatalogKey }] : []),
              ],
            },
          });
          const existing = identities[0];
          if (identities.length > 1 || (existing?.mapId && existing.mapId !== mapId))
            throw new Error(`Identidad de circuito ambigua: ${mapId}`);
          if (existingCatalogKey && existing?.catalogKey !== existingCatalogKey)
            throw new Error(`Falta el circuito emblemático existente: ${existingCatalogKey}`);
          const track = existing
            ? existing.mapId === mapId
              ? existing
              : await tx.track.update({ where: { id: existing.id }, data: { mapId } })
            : await tx.track.create({ data: { id: mapId, mapId, name, imagePath } });
          links.push({ gameCupId: gameCup.id, trackId: track.id, position });
        }
        const ordered = await tx.gameCupTrack.findMany({
          where: { gameCupId: gameCup.id },
          orderBy: { position: 'asc' },
        });
        if (
          ordered.length !== links.length ||
          links.some(
            (link, slot) =>
              link.trackId !== ordered[slot]?.trackId || link.position !== ordered[slot]?.position,
          )
        ) {
          await tx.gameCupTrack.deleteMany({ where: { gameCupId: gameCup.id } });
          await tx.gameCupTrack.createMany({ data: links });
        }
      }
    },
    { timeout: 15_000 },
  );
}
