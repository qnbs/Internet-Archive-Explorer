import path from 'node:path';

const IMPORTS = [
  // import a from './a', export { a } from './a', but not what is only a type
  /(?:^|[\n;])\s*(?:import|export)\s+(?!type\s)[^'";]*?from\s*['"]([^'"]+)['"]/g,
  // import './a'
  /(?:^|[\n;])\s*import\s*['"]([^'"]+)['"]/g,
  // import('./a'): how this app loads its areas and dialogs
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];
const ENDINGS = ['', '.ts', '.tsx', '.mjs', '.js', '/index.ts', '/index.tsx'];

const importsOf = (source) =>
  IMPORTS.flatMap((pattern) => [...source.matchAll(pattern)].map((match) => match[1]));

/** The file of the project that an import means, or nothing for a package. */
const resolveImport = (from, name, files) => {
  if (!/^(@\/|\.)/.test(name)) return undefined;
  const base = name.startsWith('@/')
    ? name.slice(2)
    : path.posix.join(path.posix.dirname(from), name);
  return ENDINGS.map((ending) => base + ending).find((file) => files.has(file));
};

/**
 * Who imports a file, for every file. Takes the sources by their path from the root, and the
 * names of further files that somebody may import, such as one that was just deleted.
 */
export const importersOf = (sources, others = []) => {
  const files = new Set([...sources.keys(), ...others]);
  const importers = new Map();
  for (const [file, source] of sources) {
    for (const name of importsOf(source)) {
      const target = resolveImport(file, name, files);
      if (target) importers.set(target, (importers.get(target) ?? new Set()).add(file));
    }
  }
  return importers;
};

/** Everything that the changed files can reach, themselves included. */
export const reachedFrom = (changed, importers) => {
  const reached = new Set(changed);
  // A set also visits what is added on the way.
  for (const file of reached) {
    for (const importer of importers.get(file) ?? []) reached.add(importer);
  }
  return reached;
};
