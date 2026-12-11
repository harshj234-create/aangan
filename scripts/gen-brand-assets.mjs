/**
 * Regenerates icon / splash / adaptive / favicon PNGs for the courtyard brand.
 * Emerald stage, ivory walls, saffron centre dot. Run: node scripts/gen-brand-assets.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'assets');
mkdirSync(assets, { recursive: true });

const EMERALD = '#0F4D3B';
const IVORY = '#FBF6EC';
const SAFFRON = '#D9963A';

/** Courtyard path in 0–100 viewBox (same as Intro / LogoMark). */
const WALL =
  'M58 80H68Q80 80 80 68V32Q80 20 68 20H32Q20 20 20 32V68Q20 80 32 80H42';

function markSvg({ size, wall, dot, bg, pad = 0.18, stroke = 7 }) {
  const vb = 100;
  const inset = vb * pad;
  const scale = (vb - inset * 2) / vb;
  const tx = inset;
  const ty = inset;
  const bgRect = bg
    ? `<rect width="${size}" height="${size}" fill="${bg}"/>`
    : `<rect width="${size}" height="${size}" fill="none"/>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${vb} ${vb}">
  ${bgRect.replace(`width="${size}"`, `width="${vb}"`).replace(`height="${size}"`, `height="${vb}"`)}
  <g transform="translate(${tx} ${ty}) scale(${scale})">
    <path d="${WALL}" stroke="${wall}" stroke-width="${stroke}" stroke-linecap="round" fill="none"/>
    <circle cx="50" cy="50" r="7" fill="${dot}"/>
  </g>
</svg>`;
}

function monoSvg(size) {
  const vb = 100;
  const pad = 0.18;
  const inset = vb * pad;
  const scale = (vb - inset * 2) / vb;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${vb} ${vb}">
  <g transform="translate(${inset} ${inset}) scale(${scale})">
    <path d="${WALL}" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" fill="none"/>
    <circle cx="50" cy="50" r="7" fill="#FFFFFF"/>
  </g>
</svg>`;
}

async function png(svg, file) {
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  writeFileSync(join(assets, file), buf);
  console.log('wrote', file, buf.length);
}

const size = 1024;
await png(markSvg({ size, wall: IVORY, dot: SAFFRON, bg: EMERALD }), 'icon.png');
await png(markSvg({ size, wall: IVORY, dot: SAFFRON, bg: null }), 'splash-icon.png');
await png(markSvg({ size, wall: IVORY, dot: SAFFRON, bg: null, pad: 0.22 }), 'android-icon-foreground.png');
await png(
  `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${EMERALD}"/>
</svg>`,
  'android-icon-background.png',
);
await png(monoSvg(size), 'android-icon-monochrome.png');
await png(markSvg({ size: 48, wall: IVORY, dot: SAFFRON, bg: EMERALD, pad: 0.16, stroke: 8 }), 'favicon.png');
console.log('done');
