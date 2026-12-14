import { createHash } from 'node:crypto';
import { trackImageLimit, type EmblematicTrackInput } from '@ring-racers/shared';
import sharp from 'sharp';
import { CompetitionError, verify } from '../competition/errors.js';

const extensions = { png: ['png'], jpeg: ['jpg', 'jpeg'], webp: ['webp'] } as const;

export async function validateTrackImage({
  filename,
  base64,
}: NonNullable<EmblematicTrackInput['image']>) {
  const extension = filename.split('.').at(-1)?.toLowerCase();
  verify(
    extension &&
      filename.includes('.') &&
      !/[\\/]/.test(filename) &&
      !Array.from(filename).some((character) => character.charCodeAt(0) < 32) &&
      Object.values(extensions)
        .flat()
        .some((allowed) => allowed === extension),
    'Seleccioná una imagen PNG, JPEG o WebP con un nombre de archivo válido.',
  );
  const input = Buffer.from(base64, 'base64');
  verify(
    input.toString('base64') === base64,
    'La imagen recibida tiene una codificación inválida.',
  );
  verify(input.length > 0 && input.length <= trackImageLimit, 'La imagen puede pesar hasta 10 MB.');

  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const format = input.subarray(0, 8).equals(png)
    ? 'png'
    : input[0] === 255 && input[1] === 216 && input[2] === 255
      ? 'jpeg'
      : input.toString('ascii', 0, 4) === 'RIFF' && input.toString('ascii', 8, 12) === 'WEBP'
        ? 'webp'
        : null;
  verify(
    format && extensions[format].some((allowed) => allowed === extension),
    'La extensión no coincide con el contenido de la imagen.',
  );

  try {
    const decoder = sharp(input, { failOn: 'warning', limitInputPixels: 24_000_000 });
    const metadata = await decoder.metadata();
    verify(
      metadata.format === format && (metadata.pages ?? 1) === 1,
      'Seleccioná una imagen estática válida.',
    );
    const contents = await decoder
      .autoOrient()
      .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
      .toFormat(format)
      .toBuffer();
    return {
      id: createHash('sha256').update(contents).digest('hex'),
      mimeType: `image/${format}`,
      contents: new Uint8Array(contents),
    };
  } catch (error) {
    if (error instanceof CompetitionError) throw error;
    throw new CompetitionError(400, 'La imagen está dañada o supera el tamaño máximo en píxeles.');
  }
}
