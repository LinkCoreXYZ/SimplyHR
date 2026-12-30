import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const outDir = path.join(root, 'public', 'icons');
await mkdir(outDir, { recursive: true });

const svg = await readFile(path.join(root, 'public', 'logo.svg'));

const jobs = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, true],
];

for (const [name, size, fullBleed] of jobs) {
  const logoSize = fullBleed ? Math.round(size * 0.82) : size;
  const logo = await sharp(svg, { density: 384 }).resize(logoSize, logoSize).png().toBuffer();
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: fullBleed ? '#14233f' : { r: 20, g: 35, b: 63, alpha: 1 },
    },
  })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(fullBleed ? path.join(root, 'public', name) : path.join(outDir, name));
  console.log('created', name);
}

await sharp(await readFile(path.join(root, 'public', 'apple-touch-icon.png'))).resize(32, 32).png().toFile(path.join(root, 'public', 'favicon.png'));
console.log('created favicon.png');
