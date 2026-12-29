import sharp from 'sharp';
import { encodeProductImage } from './product-image-codec';

describe('encodeProductImage', () => {
  it('converts PNG to WebP and limits dimensions without enlarging', async () => {
    const input = await sharp({
      create: { width: 2100, height: 1050, channels: 3, background: '#ff8500' },
    })
      .png()
      .toBuffer();
    const output = await encodeProductImage(input);
    const metadata = await sharp(output).metadata();
    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBe(2000);
    expect(metadata.height).toBe(1000);
  });

  it('rejects invalid image data', async () => {
    await expect(encodeProductImage(Buffer.from('not an image'))).rejects.toThrow();
  });
});
