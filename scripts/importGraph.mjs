import path from 'node:path';
import ts from 'typescript';

const OPTIONS = {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  allowJs: true,
};

/** Everything a file imports, also with `import()`, as TypeScript reads it. Types count too. */
const importsOf = (source) =>
  ts.preProcessFile(source, true, true).importedFiles.map(({ fileName }) => fileName);

/** The file of the project that an import means, or nothing for a package. */
const resolveImport = (from, name, files) => {
  if (!/^(@\/|\.)/.test(name)) return undefined;
  const target = name.startsWith('@/')
    ? name.slice(2)
    : path.posix.join(path.posix.dirname(from), name);
  // As it stands there: a script, or data and styles.
  if (files.has(target)) return target;
  // TypeScript knows all endings and folders. It sees the root of the project as `/`.
  const host = { fileExists: (file) => files.has(file.slice(1)), readFile: () => undefined };
  const { resolvedModule } = ts.resolveModuleName(`/${target}`, `/${from}`, OPTIONS, host);
  return resolvedModule?.resolvedFileName.slice(1);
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
