import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../..');
const LANGUAGES = ['en', 'de'] as const;
const SOURCES = ['components', 'contexts', 'hooks', 'pages', 'services', 'store', 'utils'];

const filesIn = (folder: string): string[] =>
  readdirSync(path.join(root, folder), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => path.join(folder, file));

const namespaces = readdirSync(path.join(root, 'locales/en')).map((file) => file.slice(0, -5));
/** Such as 'common:close', wherever it is written: in `t()`, in a list, or in a notice. */
const TEXT_KEY = new RegExp(
  `(['"\`])((?:${namespaces.join('|')}):[A-Za-z_][\\w-]*(?:\\.[\\w-]+)*)\\1`,
  'g',
);

const usedKeys = new Map<string, string>();
for (const file of ['App.tsx', ...SOURCES.flatMap(filesIn)]) {
  for (const [, , key] of readFileSync(path.join(root, file), 'utf8').matchAll(TEXT_KEY)) {
    if (!usedKeys.has(key)) usedKeys.set(key, file);
  }
}

const isText = (texts: unknown, steps: string[]): boolean => {
  const found = steps.reduce<unknown>(
    (part, step) => (part as Record<string, unknown> | undefined)?.[step],
    texts,
  );
  return typeof found === 'string' && found.trim() !== '';
};

describe('text keys', () => {
  it.each(LANGUAGES)('all have a text in "%s"', (language) => {
    const missing = [...usedKeys].filter(([key]) => {
      const [namespace, rest] = key.split(':');
      const texts: unknown = JSON.parse(
        readFileSync(path.join(root, 'locales', language, `${namespace}.json`), 'utf8'),
      );
      // Texts about a number come in two forms.
      return ![rest, `${rest}_other`].some((name) => isText(texts, name.split('.')));
    });
    expect(missing).toEqual([]);
  });

  it('are found at all', () => {
    expect(usedKeys.size).toBeGreaterThan(500);
    expect(usedKeys.has('common:close')).toBe(true);
  });
});
