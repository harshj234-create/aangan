import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const assets = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');

const EMERALD = '#0F4D3B';
const IVORY = '#FBF6EC';
const SAFFRON = '#D9963A';
const EMERALD_RGB = { r: 15, g: 77, b: 59, alpha: 1 };

function courtyardSvg({ wall, dot, size }) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <path d="M58 80H68Q80 80 80 68V32Q80 20 68 20H32Q20 20 20 32V68Q20 80 32 80H42" fill="none" stroke="${wall}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="7" fill="${dot}"/>
  </svg>`);
}

async function markPng({ wall, dot, size }) {
  return sharp(courtyardSvg({ wall, dot, size })).png().toBuffer();
}

async function onCanvas({ wall, dot, canvas, markRatio, bg }) {
  const mark = Math.round(canvas * markRatio);
  const pad = Math.round((canvas - mark) / 2);
  const fg = await markPng({ wall, dot, size: mark });
  return sharp({
    create: {
      width: canvas,
      height: canvas,
      channels: 4,
      background: bg ? EMERALD_RGB : { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: fg, top: pad, left: pad }])
    .png();
}

async function main() {
  await (await onCanvas({ wall: IVORY, dot: SAFFRON, canvas: 1024, markRatio: 0.62, bg: true }))
    .toFile(join(assets, 'icon.png'));

  await sharp(courtyardSvg({ wall: IVORY, dot: SAFFRON, size: 512 }))
    .png()
    .toFile(join(assets, 'splash-icon.png'));

  await (await onCanvas({ wall: IVORY, dot: SAFFRON, canvas: 1024, markRatio: 0.42, bg: false }))
    .toFile(join(assets, 'android-icon-foreground.png'));

  await sharp({
    create: { width: 1024, height: 1024, channels: 3, background: EMERALD },
  })
    .png()
    .toFile(join(assets, 'android-icon-background.png'));

  await (await onCanvas({ wall: '#FFFFFF', dot: '#FFFFFF', canvas: 1024, markRatio: 0.42, bg: false }))
    .toFile(join(assets, 'android-icon-monochrome.png'));

  await (await onCanvas({ wall: IVORY, dot: SAFFRON, canvas: 192, markRatio: 0.62, bg: true }))
    .toFile(join(assets, 'favicon.png'));
}

main();
