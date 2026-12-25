/**
 * Draws the project logo, a curious cassette, and writes every logo file from it.
 * Run after changing the drawing: pnpm run generate:brand-assets
 * The same shapes are used by components/BrandLogo.tsx and the loader in index.html.
 */

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const iconsDir = join(root, 'public/icons');
const docsDir = join(root, 'docs/brand');

const INK = '#0B2E31';
const TILE = '#0A4144';
const LABEL = '#FFF1CF';
const STRIPE = '#F0713C';
const EYE = '#FFFBEF';
/** Shell color and the deeper tone of the tape opening, for light and dark surroundings. */
const ON_LIGHT = { body: '#0E5A5E', deep: '#0A4144' };
const ON_DARK = { body: '#3DB5AC', deep: '#238880' };

const circle = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;

/** The full drawing, for 24 px and larger. */
const mark = ({ body, deep }) =>
  [
    `<rect x="2" y="10" width="60" height="44" rx="6" fill="${body}"/>`,
    `<path d="M7 17.500a2.500 2.500 0 0 1 2.500-2.500h45a2.500 2.500 0 0 1 2.500 2.500V41H7z" fill="${LABEL}"/>`,
    `<path d="M7 36.500h50V41H7z" fill="${STRIPE}"/>`,
    `<rect x="11.500" y="18" width="27" height="1.300" rx=".650" fill="${INK}" fill-opacity=".4"/>`,
    `<rect x="11" y="21.500" width="42" height="17" rx="8.500" fill="${INK}"/>`,
    ...[21, 43].flatMap((x) => [circle(x, 30, 7, EYE), circle(x + 2.2, 28.3, 3.4, INK)]),
    `<path d="M13 54l2.500-8h33l2.500 8z" fill="${deep}"/>`,
    ...[21, 28, 36, 43].map((x, i) => circle(x, 50.2, i % 3 === 0 ? 1.5 : 1.9, body)),
  ].join('');

/** Fewer, larger shapes for 16 to 32 px. */
const smallMark = ({ body, deep }) =>
  [
    `<rect x="1" y="8" width="62" height="48" rx="7" fill="${body}"/>`,
    `<path d="M7 14h50v29H7z" fill="${LABEL}"/>`,
    `<path d="M7 38h50v5H7z" fill="${STRIPE}"/>`,
    `<rect x="8" y="17" width="48" height="21" rx="10.500" fill="${INK}"/>`,
    ...[20, 44].flatMap((x) => [circle(x, 27.5, 9, EYE), circle(x + 2.5, 25.5, 4.6, INK)]),
    `<path d="M14 56l2-7h32l2 7z" fill="${deep}"/>`,
  ].join('');

/** One color, everything else is cut out. For print, stamps and themed system icons. */
const MONO = `<path fill="currentColor" fill-rule="evenodd" d="${[
  'M8 10h48a6 6 0 0 1 6 6v32a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V16a6 6 0 0 1 6-6z',
  'M19.500 20a10 10 0 0 0 0 20h25a10 10 0 0 0 0-20z',
  ...[21, 43].flatMap((x) => [
    `M${x - 7} 30a7 7 0 1 0 14 0a7 7 0 1 0-14 0z`,
    `M${x - 1.2} 28.300a3.400 3.400 0 1 1 6.800 0a3.400 3.400 0 1 1-6.800 0z`,
  ]),
  ...[20, 28, 36, 44].map(
    (x) => `M${x - 1.7} 47.500a1.700 1.700 0 1 0 3.400 0a1.700 1.700 0 1 0-3.400 0z`,
  ),
].join('')}"/>`;

const svg = (content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${content}</svg>\n`;

const tile = (padding, cornerRadius) =>
  svg(
    `<rect width="64" height="64" rx="${cornerRadius}" fill="${TILE}"/>` +
      `<g transform="translate(${padding} ${padding}) scale(${(64 - 2 * padding) / 64})">${mark(ON_DARK)}</g>`,
  );

const font = (name, file) =>
  `@font-face{font-family:${name};src:url(data:font/woff2;base64,${readFileSync(join(root, 'assets/fonts', file)).toString('base64')});font-weight:200 800}`;

const socialPreview = `<style>
${font('Title', 'archive-title-basic.woff2')}${font('Text', 'archive-text-basic.woff2')}
body{width:1200px;height:630px;background:${TILE};color:${EYE};font-family:Text;display:flex;align-items:center;gap:64px;padding:0 80px;box-sizing:border-box}
svg{width:360px;flex:none}h1{font:750 80px/1.05 Title;letter-spacing:-.01em;margin:0 0 28px}
p{font-size:32px;line-height:1.4;margin:0}p+p{font-size:23px;margin-top:36px;color:#A9D8D2}
</style>${svg(mark(ON_DARK))}<div><h1>Archive Explorer</h1>
<p>Films, music, books and classic games from the Internet Archive.</p>
<p>Independent and not affiliated with the Internet Archive.</p></div>`;

/** Keeps the recorded fingerprints in step with the generated files. */
const updateFingerprints = () => {
  const path = join(root, 'public/ASSET_PROVENANCE.json');
  let text = readFileSync(path, 'utf8');
  for (const { source } of JSON.parse(text).assets) {
    if (!source.location.startsWith('public/icons/')) continue;
    const digest = createHash('sha256')
      .update(readFileSync(join(root, source.location)))
      .digest('hex');
    text = text.replace(source.sha256, digest);
  }
  writeFileSync(path, text);
};

mkdirSync(iconsDir, { recursive: true });
mkdirSync(docsDir, { recursive: true });
writeFileSync(join(docsDir, 'logo-light.svg'), svg(mark(ON_LIGHT)));
writeFileSync(join(docsDir, 'logo-dark.svg'), svg(mark(ON_DARK)));
writeFileSync(join(docsDir, 'logo-mono.svg'), svg(MONO));
writeFileSync(join(iconsDir, 'favicon.svg'), svg(smallMark(ON_DARK)));
writeFileSync(join(iconsDir, 'icon.svg'), tile(5, 14));

const browser = await chromium.launch();
const capture = async (file, width, height, html) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<style>body{margin:0}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(iconsDir, file), omitBackground: true });
  await page.close();
};
await capture('favicon-32.png', 32, 32, svg(smallMark(ON_DARK)));
await capture('apple-touch-icon.png', 180, 180, tile(6, 0));
await capture('icon-192.png', 192, 192, tile(5, 14));
await capture('icon-512.png', 512, 512, tile(5, 14));
await capture('icon-maskable-512.png', 512, 512, tile(10, 0));
await capture('social-preview.png', 1200, 630, socialPreview);
await browser.close();

updateFingerprints();
console.log('[generate-brand-assets] Wrote the logo files in public/icons and docs/brand.');
