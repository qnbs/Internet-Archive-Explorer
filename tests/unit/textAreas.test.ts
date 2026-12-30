import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

/** Texts that are there from the start. All others come with the part that asks for them. */
const always = new Set(
  [
    ...(/const NAMESPACES = \[([^\]]+)\]/.exec(read('store/i18n.ts'))?.[1] ?? '').matchAll(/\w+/g),
  ].map(String),
);

const resolve = (from: string, target: string): string | undefined => {
  if (!/^(@\/|\.)/.test(target)) return undefined;
  const file = target.startsWith('@/') ? target.slice(2) : path.join(path.dirname(from), target);
  return [`${file}.tsx`, `${file}.ts`, `${file}/index.ts`, `${file}/index.tsx`].find((candidate) =>
    existsSync(path.join(root, candidate)),
  );
};

const LOADED_WITH_TEXTS =
  /withTexts\(\s*(\[[^\]]*\]|'\w+'),\s*\(\)\s*=>\s*import\('([^']+)'\),?\s*\)/g;
const IMPORTS = /(?:^|\n)(?:import|export)\s(?!type\s)[^;]*?from\s+'([^']+)'|import\('([^']+)'\)/g;
const TEXT_KEY = /['"`]([a-zA-Z]+):[A-Za-z_][\w-]*(?:\.[\w-]+)*['"`]/g;

interface Part {
  file: string;
  areas: string[];
}

const resolveAll = (from: string, targets: string[]): string[] =>
  targets.flatMap((target) => resolve(from, target) ?? []);

/** What a file shows itself, in one or several steps. */
const importsOf = (file: string): string[] => {
  const rest = read(file).replace(LOADED_WITH_TEXTS, '');
  return resolveAll(
    file,
    [...rest.matchAll(IMPORTS)].map(([, fixed, lazy]) => fixed ?? lazy),
  );
};

const partsOf = (file: string): Part[] =>
  [...read(file).matchAll(LOADED_WITH_TEXTS)].flatMap(([, areas, target]) =>
    resolveAll(file, [target]).map((part) => ({
      file: part,
      areas: [...areas.matchAll(/\w+/g)].map(String),
    })),
  );

/** Everything that is on the page together with a part, and the parts that it loads later. */
const lookAt = (entry: string) => {
  const files = new Set([entry]);
  // A set also hands out what is added on the way.
  for (const file of files) importsOf(file).forEach((next) => void files.add(next));
  return { files, later: [...files].flatMap(partsOf) };
};

/** Tables in `store/` and `utils/` only name a text. It is shown by a component or a hook. */
const showsTexts = (file: string) => file.endsWith('.tsx') || file.startsWith('hooks/');

const isArea = (name: string) => existsSync(path.join(root, `locales/en/${name}.json`));

/** Such as "BookReaderModal.tsx needs readAloud for hooks/useReadingVoice.ts". */
const missing = new Set<string>();
const seen = new Set<string>();
const check = ({ file: entry, areas }: Part) => {
  const id = `${entry} ${areas.join()}`;
  if (seen.has(id)) return;
  seen.add(id);
  const { files, later } = lookAt(entry);
  // Some parts fetch their texts themselves.
  const own = [...files].flatMap((file) =>
    [...read(file).matchAll(/loadAreaTexts\('(\w+)'\)/g)].map(([, area]) => area),
  );
  for (const file of [...files].filter(showsTexts)) {
    for (const [, area] of read(file).matchAll(TEXT_KEY)) {
      if (isArea(area) && ![...always, ...areas, ...own].includes(area)) {
        missing.add(`${entry} needs ${area} for ${file}`);
      }
    }
  }
  for (const part of later) check({ file: part.file, areas: [...areas, ...part.areas] });
};

describe('texts that load with their part of the app', () => {
  check({ file: 'App.tsx', areas: [] });

  it('are all named where the part is loaded', () => {
    expect([...missing]).toEqual([]);
  });

  it('are really looked at', () => {
    expect(always.has('common')).toBe(true);
    expect(seen.size).toBeGreaterThan(15);
  });
});
