import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const assets = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');

const EMERALD = '#0F4D3B';
const IVORY = '#FBF6EC';
const SAFFRON = '#D9963A';
const EMERALD_RGB = { r: 15, g: 77, b: 59, alpha: 1 };

// The courtyard: a wall with an open gate at the bottom, and the saffron sun in the middle.
// inset = how far the wall sits from the edge (0-50), out of 100.
function courtyardSvg({ wall, dot, size, inset = 20, stroke = 8, dotR = 7, bg }) {
  const a = inset, b = 100 - inset, r = Math.max(8, 30 - inset), gate = 8;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    ${bg ? `<rect width="100" height="100" fill="${bg}"/>` : ''}
    <path d="M${50 + gate} ${b}H${b - r}Q${b} ${b} ${b} ${b - r}V${a + r}Q${b} ${a} ${b - r} ${a}H${a + r}Q${a} ${a} ${a} ${a + r}V${b - r}Q${a} ${b} ${a + r} ${b}H${50 - gate}" fill="none" stroke="${wall}" stroke-width="${stroke}" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="${dotR}" fill="${dot}"/>
  </svg>`);
}
// App icon: the wall runs close to the edge of the icon (inside the rounded corners iOS cuts),
// and the sun is about twice as big as before.
const ICON = { inset: 11, stroke: 8.5, dotR: 15 };
const ICON_ANDROID = { inset: 6, stroke: 9, dotR: 16 };

async function markPng({ wall, dot, size, ...geo }) {
  return sharp(courtyardSvg({ wall, dot, size, ...geo })).png().toBuffer();
}

async function onCanvas({ wall, dot, canvas, markRatio, bg, ...geo }) {
  const mark = Math.round(canvas * markRatio);
  const pad = Math.round((canvas - mark) / 2);
  const fg = await markPng({ wall, dot, size: mark, ...geo });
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
  await sharp(courtyardSvg({ wall: IVORY, dot: SAFFRON, size: 1024, bg: EMERALD, ...ICON }))
    .flatten({ background: EMERALD }).png()
    .toFile(join(assets, 'icon.png'));

  await sharp(courtyardSvg({ wall: IVORY, dot: SAFFRON, size: 512 }))
    .png()
    .toFile(join(assets, 'splash-icon.png'));

  await (await onCanvas({ wall: IVORY, dot: SAFFRON, canvas: 1024, markRatio: 0.5, bg: false, ...ICON_ANDROID }))
    .toFile(join(assets, 'android-icon-foreground.png'));

  await sharp({
    create: { width: 1024, height: 1024, channels: 3, background: EMERALD },
  })
    .png()
    .toFile(join(assets, 'android-icon-background.png'));

  await (await onCanvas({ wall: '#FFFFFF', dot: '#FFFFFF', canvas: 1024, markRatio: 0.5, bg: false, ...ICON_ANDROID }))
    .toFile(join(assets, 'android-icon-monochrome.png'));

  await sharp(courtyardSvg({ wall: IVORY, dot: SAFFRON, size: 192, bg: EMERALD, ...ICON }))
    .png()
    .toFile(join(assets, 'favicon.png'));
}

main();
