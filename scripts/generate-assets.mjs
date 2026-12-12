import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const out = path.join(process.cwd(), 'assets');
await mkdir(out, { recursive: true });

const cream = '#F6F2E8';
const green = '#2C4A3A';
const sage = '#A9B9A0';

const bars = (color, x = 0, y = 0, scale = 1) => `
  <g transform="translate(${x} ${y}) scale(${scale})" fill="${color}">
    <rect x="0" y="222" width="78" height="216" rx="3" />
    <rect x="122" y="126" width="78" height="312" rx="3" />
    <rect x="244" y="26" width="78" height="412" rx="3" />
  </g>`;

const swoosh = (color) => `
  <path d="M0 760 C 170 700, 300 790, 512 720" stroke="${color}" stroke-width="8"
    fill="none" stroke-linecap="round" opacity="0.9" />
  <path d="M0 812 C 180 752, 330 842, 512 772" stroke="${color}" stroke-width="4"
    fill="none" stroke-linecap="round" opacity="0.5" />`;

const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
  <rect width="1024" height="1024" fill="${cream}" />
  <g transform="translate(325 265) scale(1.15)">${bars(green)}</g>
  ${swoosh(sage)}
</svg>`;

const foreground = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
  <g transform="translate(343 282) scale(1.05)">${bars(green)}</g>
</svg>`;

const monochrome = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
  <g transform="translate(343 282) scale(1.05)">${bars('#FFFFFF')}</g>
</svg>`;

const splash = (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
  <g transform="translate(322 253) scale(1.18)">${bars(color)}</g>
</svg>`;

const background = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
  <rect width="1024" height="1024" fill="${cream}" />
</svg>`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
  <rect width="128" height="128" rx="24" fill="${cream}" />
  <g transform="translate(34 23) scale(0.19)">${bars(green)}</g>
</svg>`;

async function render(svg, file, size) {
  await sharp(Buffer.from(svg), { density: 300 })
    .resize(size, size)
    .png()
    .toFile(path.join(out, file));
}

await Promise.all([
  render(icon, 'icon.png', 1024),
  render(foreground, 'android-icon-foreground.png', 1024),
  render(background, 'android-icon-background.png', 1024),
  render(monochrome, 'android-icon-monochrome.png', 1024),
  render(splash(green), 'splash-icon.png', 512),
  render(splash(cream), 'splash-icon-dark.png', 512),
  render(favicon, 'favicon.png', 128),
]);

console.log('Assets generated in', out);
