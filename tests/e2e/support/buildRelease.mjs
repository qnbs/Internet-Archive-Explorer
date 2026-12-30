import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'vite';

/**
 * Builds the app the way it is published, as release "one" or "two". They differ like two real
 * releases do: in the start file, in one area and in a text.
 */
const [name, outDir] = process.argv.slice(2);
const publicDir = `${outDir}-public`;
cpSync('public', publicDir, { recursive: true });
for (const language of ['de', 'en']) {
  const file = path.join(publicDir, 'locales', language, 'help.json');
  const texts = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify({ ...texts, release: name }));
}

const CHANGED = /\/(index\.tsx|pages\/HelpView\.tsx)$/;
await build({
  logLevel: 'error',
  publicDir,
  build: { outDir, emptyOutDir: true },
  plugins: [
    {
      name: 'release-name',
      enforce: 'post',
      transform: (code, id) =>
        CHANGED.test(id)
          ? `${code}\ndocument.documentElement.dataset.release = ${JSON.stringify(name)};`
          : undefined,
    },
  ],
});
rmSync(publicDir, { recursive: true });
