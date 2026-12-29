import sharp from 'sharp';

/** Convertit uniquement les formats acceptés, en limitant la taille décompressée. */
export async function encodeProductImage(input: Buffer): Promise<Buffer> {
  const image = sharp(input, { limitInputPixels: 40_000_000, failOn: 'error' });
  const metadata = await image.metadata();
  if (
    !['jpeg', 'png', 'webp', 'heif', 'avif'].includes(metadata.format ?? '') ||
    (metadata.pages ?? 1) > 1
  ) {
    throw new Error('Unsupported or animated image');
  }
  return image
    .rotate()
    .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer();
}
