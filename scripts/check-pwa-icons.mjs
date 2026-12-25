/**
 * Ensures the committed app icons exist, have the declared size and are listed in the manifest.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

const SIZES = {
  'icons/favicon-32.png': [32, 32],
  'icons/apple-touch-icon.png': [180, 180],
  'icons/icon-192.png': [192, 192],
  'icons/icon-512.png': [512, 512],
  'icons/icon-maskable-512.png': [512, 512],
  'icons/social-preview.png': [1200, 630],
};
const MANIFEST_ICONS = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon.svg'];

const problems = [];

for (const [file, [width, height]] of Object.entries(SIZES)) {
  const path = join(publicDir, file);
  if (!existsSync(path)) {
    problems.push(`Missing ${file}`);
    continue;
  }
  // Width and height sit at a fixed place in the PNG header.
  const png = readFileSync(path);
  const actual = `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
  if (actual !== `${width}x${height}`) {
    problems.push(`${file} is ${actual}, expected ${width}x${height}`);
  }
}

const manifest = readFileSync(join(publicDir, 'manifest.template.json'), 'utf8');
for (const icon of MANIFEST_ICONS) {
  if (!manifest.includes(`./icons/${icon}`)) problems.push(`The manifest does not list ${icon}`);
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`[check-pwa-icons] ${problem}`);
  console.error('[check-pwa-icons] Run pnpm run generate:brand-assets.');
  process.exit(1);
}

console.log('[check-pwa-icons] App icons are complete.');
