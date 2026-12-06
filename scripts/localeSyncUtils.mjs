import fs from 'node:fs';
import path from 'node:path';

const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isMissingFileError(error) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT';
}

export function assertNoSymlinkPath(root, candidate, allowMissingLeaf = false) {
  const rootPath = path.resolve(root);
  const candidatePath = path.resolve(candidate);
  const relativePath = path.relative(rootPath, candidatePath);

  if (
    relativePath === '..' ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error('Refusing to access a locale path outside its root.');
  }

  const rootStats = fs.lstatSync(rootPath);
  if (rootStats.isSymbolicLink() || !rootStats.isDirectory()) {
    throw new Error('Locale path root must be a regular directory.');
  }

  const segments = relativePath ? relativePath.split(path.sep) : [];
  let currentPath = rootPath;

  for (const [index, segment] of segments.entries()) {
    currentPath = path.join(currentPath, segment);
    let stats;
    try {
      stats = fs.lstatSync(currentPath);
    } catch (error) {
      if (allowMissingLeaf && index === segments.length - 1 && isMissingFileError(error)) {
        return;
      }
      throw error;
    }

    if (stats.isSymbolicLink()) {
      throw new Error('Refusing to follow symlinks while syncing locales.');
    }
    if (index < segments.length - 1 && !stats.isDirectory()) {
      throw new Error('Locale path contains a non-directory component.');
    }
  }
}

export function assertNoSymlinkTree(directory) {
  const directoryPath = path.resolve(directory);
  const directoryStats = fs.lstatSync(directoryPath);
  if (directoryStats.isSymbolicLink() || !directoryStats.isDirectory()) {
    throw new Error('Locale source must be a regular directory.');
  }

  for (const entry of fs.readdirSync(directoryPath, { withFileTypes: true })) {
    const entryPath = path.join(directoryPath, entry.name);
    const entryStats = fs.lstatSync(entryPath);

    if (entryStats.isSymbolicLink()) {
      throw new Error('Refusing to copy locale symlinks.');
    }
    if (entryStats.isDirectory()) {
      assertNoSymlinkTree(entryPath);
    }
  }
}

export function readFileNoFollow(root, filePath) {
  assertNoSymlinkPath(root, filePath, true);

  let descriptor;
  try {
    descriptor = fs.openSync(filePath, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0));
  } catch (error) {
    if (isMissingFileError(error)) {
      return undefined;
    }
    throw error;
  }

  try {
    return fs.readFileSync(descriptor, 'utf8');
  } finally {
    fs.closeSync(descriptor);
  }
}

export function writeFileNoFollow(root, filePath, content) {
  assertNoSymlinkPath(root, filePath, true);

  const descriptor = fs.openSync(
    filePath,
    fs.constants.O_WRONLY |
      fs.constants.O_CREAT |
      fs.constants.O_TRUNC |
      (fs.constants.O_NOFOLLOW ?? 0),
    0o666,
  );
  try {
    fs.writeFileSync(descriptor, content, 'utf8');
  } finally {
    fs.closeSync(descriptor);
  }
}

function isPlainObject(value) {
  if (typeof value !== 'object' || value === null) return false;

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function setDeep(obj, dotPath, value) {
  const parts = dotPath.split('.');
  if (parts.some((part) => PROTOTYPE_KEYS.has(part))) {
    throw new Error('Cannot write a prototype-sensitive locale key path.');
  }
  if (parts.some((part) => part.length === 0)) {
    throw new Error('Locale key paths must not contain empty segments.');
  }

  let cur = obj;
  for (const part of parts.slice(0, -1)) {
    const child = Object.hasOwn(cur, part) ? cur[part] : undefined;
    if (!isPlainObject(child)) {
      const next = {};
      Object.defineProperty(cur, part, {
        configurable: true,
        enumerable: true,
        value: next,
        writable: true,
      });
      cur = next;
    } else {
      cur = child;
    }
  }

  Object.defineProperty(cur, parts[parts.length - 1], {
    configurable: true,
    enumerable: true,
    value,
    writable: true,
  });
}
