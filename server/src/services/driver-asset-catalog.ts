import { readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { z } from 'zod';
import { assetDirectory } from '../config/assets.js';

const manifestSchema = z.object({
  pilot_count: z.number().int(),
  pilots: z.array(
    z.object({
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      display_name: z.string().trim().min(1),
      realname_from_skin: z.string().trim().min(1),
      portrait_file: z.string().optional(),
      ranking_file: z.string().optional(),
      minimap_file: z.string().optional(),
    }),
  ),
});

export function normalizeDriverName(name: string) {
  return name.trim().toLowerCase();
}

export async function readDriverAssetCatalog() {
  const [manifest, files] = await Promise.all([
    readFile(join(assetDirectory, 'characters.json'), 'utf8'),
    readdir(join(assetDirectory, 'characters'), { recursive: true, withFileTypes: true }),
  ]);
  const catalog = manifestSchema.parse(JSON.parse(manifest));
  const identities = new Set<string>();
  const slugs = new Set(catalog.pilots.map((pilot) => pilot.slug));
  if (slugs.size !== catalog.pilot_count || catalog.pilots.length !== catalog.pilot_count) {
    throw new Error('El manifiesto de pilotos contiene duplicados o un total inconsistente.');
  }

  const availablePaths = new Set(
    files
      .filter((file) => file.isFile() && file.name.endsWith('.png'))
      .map((file) =>
        relative(assetDirectory, join(file.parentPath, file.name)).split(sep).join('/'),
      ),
  );

  return catalog.pilots.map((pilot) => {
    const { slug, display_name: name, realname_from_skin: skinName } = pilot;
    const aliases = [...new Set([normalizeDriverName(name), normalizeDriverName(skinName)])];
    for (const alias of aliases) {
      if (identities.has(alias)) throw new Error(`Identidad repetida en el manifiesto: ${alias}`);
      identities.add(alias);
    }

    function image(folder: string, declaredPath?: string) {
      const filename = `${slug}.png`;
      const directory = `characters/${folder}/`;
      const path = declaredPath ?? directory + filename;
      if (!path.startsWith(directory) || path.split('/').at(-1) !== filename) {
        throw new Error(`Ruta incompatible con el piloto ${name}: ${path}`);
      }
      return { path, url: availablePaths.has(path) ? `/assets/${path}` : null };
    }

    return {
      name,
      slug,
      aliases,
      portrait: image('portraits', pilot.portrait_file),
      ranking: image('ranking', pilot.ranking_file),
      minimap: image('minimap', pilot.minimap_file),
    };
  });
}
