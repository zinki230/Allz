import { PrismaPg } from '@prisma/adapter-pg';
import { createHash } from 'node:crypto';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { basename, extname, isAbsolute, relative, resolve } from 'node:path';
import { PrismaClient } from '../src/generated/prisma/client';
import { encodeProductImage } from '../src/modules/catalog/product-image-codec';

const apply = process.argv.includes('--apply');
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const uploads = resolve(process.env.UPLOAD_DIR ?? resolve(process.cwd(), 'uploads'));
const publicImages = resolve(process.cwd(), '../frontend/public/images');
const hosts = new Set(['allz-store.com', 'api.allz-store.com']);

function within(root: string, file: string) {
  const path = relative(root, file);
  return path !== '..' && !path.startsWith('../') && !path.startsWith('..\\') && !isAbsolute(path);
}

async function existingFile(root: string, path: string) {
  const file = resolve(root, path);
  if (!within(root, file)) throw new Error('Invalid path');
  const actual = await realpath(file);
  if (!within(await realpath(root), actual)) throw new Error('Invalid path');
  return actual;
}

async function migrateUrl(raw: string): Promise<string | null> {
  const relativeUrl = raw.startsWith('/') && !raw.startsWith('//');
  const url = new URL(raw, 'https://allz-store.com');
  if ((!relativeUrl && !hosts.has(url.hostname)) || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error('External URL');
  }
  const pathname = decodeURIComponent(url.pathname);
  if (extname(pathname).toLowerCase() === '.webp') return null;
  if (!['.jpg', '.jpeg', '.png', '.avif'].includes(extname(pathname).toLowerCase())) {
    throw new Error('Unsupported extension');
  }
  let nextPath: string;
  if (pathname.startsWith('/images/')) {
    nextPath = pathname.slice(0, -extname(pathname).length) + '.webp';
    await existingFile(publicImages, nextPath.slice('/images/'.length));
  } else if (pathname.startsWith('/uploads/')) {
    const source = await existingFile(uploads, pathname.slice('/uploads/'.length));
    const input = await readFile(source);
    const hash = createHash('sha256').update(input).digest('hex').slice(0, 16);
    const filename = `${basename(source, extname(source))}-${hash}.webp`;
    const output = await encodeProductImage(input);
    if (apply) {
      try {
        await writeFile(resolve(uploads, filename), output, { flag: 'wx' });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      }
    }
    nextPath = `/uploads/${filename}`;
  } else {
    throw new Error('Unmanaged path');
  }
  url.pathname = nextPath;
  return relativeUrl ? `${url.pathname}${url.search}${url.hash}` : url.toString();
}

async function main() {
  let cursor: string | undefined;
  let converted = 0;
  let unchanged = 0;
  let failed = 0;
  for (;;) {
    const images = await prisma.productImage.findMany({
      orderBy: { id: 'asc' },
      take: 200,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: { id: true, url: true },
    });
    if (!images.length) break;
    for (const image of images) {
      try {
        const next = await migrateUrl(image.url);
        if (!next) {
          unchanged++;
          continue;
        }
        if (apply) {
          const result = await prisma.productImage.updateMany({
            where: { id: image.id, url: image.url },
            data: { url: next },
          });
          if (!result.count) throw new Error('Image changed concurrently');
        }
        console.log(JSON.stringify({ id: image.id, previous: image.url, next, applied: apply }));
        converted++;
      } catch (error) {
        console.error(JSON.stringify({ id: image.id, error: String(error) }));
        failed++;
      }
    }
    cursor = images[images.length - 1]?.id;
  }
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', converted, unchanged, failed }));
  if (failed) process.exitCode = 1;
}

void main().finally(() => prisma.$disconnect());
