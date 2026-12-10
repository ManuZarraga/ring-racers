import type { Prisma, PrismaClient } from '../generated/prisma/client.js';
import { normalizeDriverName, readDriverAssetCatalog } from './driver-asset-catalog.js';

const imageFields = ['portraitPath', 'rankingIconPath', 'minimapIconPath'] as const;

export async function seedDriverAssets(database: PrismaClient) {
  const catalog = await readDriverAssetCatalog();

  await database.$transaction(async (transaction) => {
    const existingDrivers = await transaction.driver.findMany({
      select: {
        id: true,
        name: true,
        catalogKey: true,
        portraitPath: true,
        rankingIconPath: true,
        minimapIconPath: true,
      },
    });

    for (const { name, slug, aliases, portrait, ranking, minimap } of catalog) {
      const images = {
        portraitPath: portrait.url,
        rankingIconPath: ranking.url,
        minimapIconPath: minimap.url,
      };
      const saved = existingDrivers.find((driver) => driver.catalogKey === slug);
      const candidates = existingDrivers.filter(
        (driver) => !driver.catalogKey && aliases.includes(normalizeDriverName(driver.name)),
      );
      const existing = saved ?? candidates.find((driver) => driver.name === name) ?? candidates[0];
      if (!existing) {
        await transaction.driver.create({ data: { name, catalogKey: slug, ...images } });
        continue;
      }

      if (!saved && existing.name !== name && candidates.length > 1) {
        throw new Error(`Hay varios registros posibles para el piloto ${name}.`);
      }

      const data: Prisma.DriverUpdateInput = {};
      if (!saved) {
        data.catalogKey = slug;
        data.name = name;
      }
      for (const field of imageFields) {
        if (existing[field] === null && images[field] !== null) data[field] = images[field];
      }
      if (Object.keys(data).length) {
        await transaction.driver.update({ where: { id: existing.id }, data });
      }
    }
  });
}
