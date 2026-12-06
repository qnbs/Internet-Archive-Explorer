import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MEDIA_EXTENSIONS = new Set([
  '.aac',
  '.avif',
  '.bin',
  '.bmp',
  '.eot',
  '.flac',
  '.gif',
  '.glb',
  '.gltf',
  '.ico',
  '.jpeg',
  '.jpg',
  '.m4a',
  '.mkv',
  '.mov',
  '.mp3',
  '.mp4',
  '.ogg',
  '.otf',
  '.pdf',
  '.png',
  '.svg',
  '.ttf',
  '.wav',
  '.webm',
  '.webp',
  '.woff',
  '.woff2',
  '.wasm',
]);

function isMediaFile(file) {
  return MEDIA_EXTENSIONS.has(extname(file).toLowerCase());
}

function matchesPathPattern(pattern, file) {
  const wildcardIndex = pattern.indexOf('*');
  if (wildcardIndex === -1) return pattern === file;
  if (pattern.indexOf('*', wildcardIndex + 1) !== -1) return false;

  const prefix = pattern.slice(0, wildcardIndex);
  const suffix = pattern.slice(wildcardIndex + 1);
  const middle = file.slice(prefix.length, file.length - suffix.length);

  return file.startsWith(prefix) && file.endsWith(suffix) && !middle.includes('/');
}

function getJsonPointerValue(value, pointer) {
  if (!pointer.startsWith('/')) return undefined;

  return pointer
    .slice(1)
    .split('/')
    .map((segment) => segment.replaceAll('~1', '/').replaceAll('~0', '~'))
    .reduce((current, segment) => current?.[segment], value);
}

function getManifestAssetReferences(manifest, errors) {
  const references = [];

  for (const collectionName of ['icons', 'screenshots']) {
    const collection = manifest[collectionName] === undefined ? [] : manifest[collectionName];
    if (!Array.isArray(collection)) {
      errors.push(`manifest.json ${collectionName} must be an array.`);
      continue;
    }

    collection.forEach((asset, index) => {
      if (typeof asset?.src !== 'string') {
        errors.push(`manifest.json ${collectionName}[${index}].src must be a string.`);
        return;
      }
      if (asset.src.trim().length === 0) {
        errors.push(`manifest.json ${collectionName}[${index}].src must not be empty.`);
        return;
      }
      references.push({ pointer: `/${collectionName}/${index}/src`, src: asset.src });
    });
  }

  const shortcuts = manifest.shortcuts === undefined ? [] : manifest.shortcuts;
  if (!Array.isArray(shortcuts)) {
    errors.push('manifest.json shortcuts must be an array.');
  } else {
    shortcuts.forEach((shortcut, shortcutIndex) => {
      const icons = shortcut?.icons === undefined ? [] : shortcut.icons;
      if (!Array.isArray(icons)) {
        errors.push(`manifest.json shortcuts[${shortcutIndex}].icons must be an array.`);
        return;
      }
      icons.forEach((icon, iconIndex) => {
        if (typeof icon?.src !== 'string') {
          errors.push(
            `manifest.json shortcuts[${shortcutIndex}].icons[${iconIndex}].src must be a string.`,
          );
          return;
        }
        if (icon.src.trim().length === 0) {
          errors.push(
            `manifest.json shortcuts[${shortcutIndex}].icons[${iconIndex}].src must not be empty.`,
          );
          return;
        }
        references.push({
          pointer: `/shortcuts/${shortcutIndex}/icons/${iconIndex}/src`,
          src: icon.src,
        });
      });
    });
  }

  return references;
}

function validateAssetIdentity(asset, label, ids, errors) {
  if (typeof asset?.id !== 'string' || asset.id.length === 0) {
    errors.push(`${label} must have a stable id.`);
  } else if (ids.has(asset.id)) {
    errors.push(`Duplicate asset id: ${asset.id}.`);
  } else {
    ids.add(asset.id);
  }
  if (typeof asset?.identity !== 'string' || asset.identity.length === 0) {
    errors.push(`${label} must have an identity.`);
  }
  if (typeof asset?.kind !== 'string' || asset.kind.length === 0) {
    errors.push(`${label} must identify its asset kind.`);
  }
}

function isAbsoluteHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.length > 0;
  } catch {
    return false;
  }
}

function validateAssetSource(asset, label, errors) {
  const source = asset?.source;
  if (typeof source?.location !== 'string' || source.location.length === 0) {
    errors.push(`${label} must record a source location, even when ownership is unresolved.`);
    return;
  }
  if (asset?.license?.status === 'verified' && !isAbsoluteHttpsUrl(source.authoritativeSource)) {
    errors.push(
      `${label} must provide an absolute HTTPS authoritative source when its license is verified.`,
    );
  }
  if (source.location.startsWith('npm:')) {
    if (
      typeof source.version !== 'string' ||
      typeof source.integrity !== 'string' ||
      typeof source.packagePath !== 'string' ||
      source.packagePath.length === 0 ||
      source.packagePath.startsWith('/') ||
      source.packagePath.split(/[\\/]/).includes('..')
    ) {
      errors.push(`${label} must pin its exact npm version, package file, and lockfile integrity.`);
    }
    if (!/^[a-f0-9]{64}$/.test(source.sha256 ?? '')) {
      errors.push(`${label} must pin the SHA-256 of its npm package file.`);
    }
    return;
  }
  if (!/^[a-f0-9]{64}$/.test(source.sha256 ?? '')) {
    errors.push(`${label} must pin the SHA-256 of its tracked source asset.`);
  }
}

function validateAssetLicense(asset, label, errors) {
  const license = asset?.license;
  const statuses = ['verified', 'partially-verified', 'unresolved'];
  if (!statuses.includes(license?.status)) {
    errors.push(`${label} must use a recognized license status.`);
  }
  if (license?.status === 'unresolved' && license.spdxExpression !== null) {
    errors.push(`${label} must not assert an SPDX expression while its license is unresolved.`);
  }
  if (
    ['verified', 'partially-verified'].includes(license?.status) &&
    typeof license.spdxExpression !== 'string'
  ) {
    errors.push(`${label} must record its declared SPDX expression.`);
  }
  if (!Array.isArray(license?.evidence) || license.evidence.length === 0) {
    errors.push(`${label} must record the available license/provenance evidence.`);
  }
  for (const field of [
    'copyright',
    'attributionRequirements',
    'redistribution',
    'modification',
    'trademark',
  ]) {
    if (!(field in (license ?? {}))) {
      errors.push(`${label} must explicitly record ${field} requirements or uncertainty.`);
    }
  }
  if (
    license?.status !== 'verified' &&
    (!Array.isArray(license?.openQuestions) || license.openQuestions.length === 0)
  ) {
    errors.push(`${label} must record unresolved provenance or license questions.`);
  }
}

function validateAssetRecord(asset, index, ids, errors) {
  const label = asset?.id || `assets[${index}]`;
  validateAssetIdentity(asset, label, ids, errors);
  validateAssetSource(asset, label, errors);
  validateAssetLicense(asset, label, errors);

  if (!['high', 'medium', 'low'].includes(asset?.confidence)) {
    errors.push(`${label} must record a high, medium, or low evidence confidence.`);
  }
  if (!Array.isArray(asset?.targets) || asset.targets.length === 0) {
    errors.push(`${label} must list its distribution targets.`);
  }
  if (typeof asset?.decision !== 'string' || asset.decision.length === 0) {
    errors.push(`${label} must record a retention or replacement decision.`);
  }
}

function registerEmbeddedPath(distributionPath, label, context) {
  const separator = distributionPath.indexOf('#');
  const filePath = distributionPath.slice(0, separator);
  const pointer = distributionPath.slice(separator + 1);
  if (filePath !== 'manifest.json' || !context.files.has(filePath)) {
    context.errors.push(`${label} references a missing or unsupported embedded asset file.`);
    return;
  }

  const value = getJsonPointerValue(context.manifest, pointer);
  if (typeof value !== 'string' || !value.startsWith('data:image/svg+xml')) {
    context.errors.push(`${label} does not resolve to an embedded SVG data URI in manifest.json.`);
    return;
  }
  context.embeddedPointers.add(distributionPath);
}

function registerMediaPath(distributionPath, label, context) {
  if (distributionPath.startsWith('/') || distributionPath.split('/').includes('..')) {
    context.errors.push(`${label} has a distribution path outside the build root.`);
    return;
  }

  const matches = context.distributedFiles.filter((file) =>
    matchesPathPattern(distributionPath, file),
  );
  if (matches.length === 0) {
    context.errors.push(
      `${label} distribution path matched no production files: ${distributionPath}.`,
    );
    return;
  }

  for (const file of matches) {
    const owners = context.distributionOwners.get(file) ?? new Set();
    owners.add(label);
    context.distributionOwners.set(file, owners);
  }
}

function registerAssetDistributionPaths(asset, label, context) {
  if (!Array.isArray(asset?.distributionPaths) || asset.distributionPaths.length === 0) {
    context.errors.push(`${label} must list at least one production distribution path.`);
    return;
  }

  for (const distributionPath of asset.distributionPaths) {
    if (typeof distributionPath !== 'string' || distributionPath.length === 0) {
      context.errors.push(`${label} has an invalid distribution path.`);
    } else if (distributionPath.includes('#')) {
      registerEmbeddedPath(distributionPath, label, context);
    } else {
      registerMediaPath(distributionPath, label, context);
    }
  }
}

function validateMediaCoverage(distributedFiles, distributionOwners, errors) {
  for (const file of distributedFiles) {
    if (!isMediaFile(file)) continue;
    const owners = distributionOwners.get(file);
    if (!owners) {
      errors.push(`Uninventoried production media file: ${file}.`);
    } else if (owners.size > 1) {
      errors.push(`Production media file is assigned to multiple records: ${file}.`);
    }
  }
}

function validateManifestReference(reference, context) {
  if (reference.src.startsWith('data:')) {
    if (!context.embeddedPointers.has(`manifest.json#${reference.pointer}`)) {
      context.errors.push(`Uninventoried embedded PWA manifest asset: ${reference.pointer}.`);
    }
    return;
  }

  let url;
  try {
    url = new URL(reference.src, 'https://asset-inventory.invalid/manifest.json');
  } catch {
    context.errors.push(`Invalid PWA manifest asset URL at ${reference.pointer}.`);
    return;
  }
  if (url.origin !== 'https://asset-inventory.invalid') {
    context.errors.push(
      `External PWA manifest asset is not locally inventoried: ${reference.pointer}.`,
    );
    return;
  }

  let file;
  try {
    file = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  } catch {
    context.errors.push(`Invalid encoded PWA manifest asset path at ${reference.pointer}.`);
    return;
  }
  if (!context.files.has(file)) {
    context.errors.push(`PWA manifest asset is missing from the build: ${reference.pointer}.`);
  } else if (!context.distributionOwners.has(file)) {
    context.errors.push(`PWA manifest asset is not inventoried: ${reference.pointer}.`);
  }
}

function validateManifestReferences(manifest, context) {
  const references = getManifestAssetReferences(manifest, context.errors);
  for (const reference of references) validateManifestReference(reference, context);
}

export function validateAssetInventory(inventory, distributedFiles, manifest) {
  const errors = [];
  const assets = inventory?.assets;
  if (inventory?.schemaVersion !== 1) errors.push('Asset inventory schemaVersion must be 1.');
  if (!Array.isArray(assets) || assets.length === 0) {
    errors.push('Asset inventory must contain at least one asset record.');
    return errors;
  }
  if (!manifest || typeof manifest !== 'object') {
    errors.push('Production manifest must be a JSON object.');
    return errors;
  }

  const context = {
    errors,
    files: new Set(distributedFiles),
    distributedFiles,
    distributionOwners: new Map(),
    embeddedPointers: new Set(),
    manifest,
  };
  const ids = new Set();
  assets.forEach((asset, index) => {
    validateAssetRecord(asset, index, ids, errors);
    registerAssetDistributionPaths(asset, asset?.id || `assets[${index}]`, context);
  });

  validateMediaCoverage(distributedFiles, context.distributionOwners, errors);
  validateManifestReferences(manifest, context);
  return errors;
}

export function validatePackageLockReferences(inventory, lockfileText) {
  const errors = [];

  for (const asset of Array.isArray(inventory?.assets) ? inventory.assets : []) {
    const source = asset?.source;
    if (typeof source?.location !== 'string' || !source.location.startsWith('npm:')) continue;

    const packageName = source.location.slice('npm:'.length);
    const locator = `${packageName}@${source.version}`;
    const lines = lockfileText.split(/\r?\n/);
    const recordStart = lines.findIndex((line) =>
      [`'${locator}':`, `"${locator}":`, `${locator}:`].includes(line.trim()),
    );

    if (recordStart === -1) {
      errors.push(`${asset.id} package version is missing from pnpm-lock.yaml: ${locator}.`);
      continue;
    }

    const nextRecord = lines.findIndex(
      (line, index) => index > recordStart && /^ {2}\S/.test(line),
    );
    const record = lines
      .slice(recordStart + 1, nextRecord === -1 ? undefined : nextRecord)
      .join('\n');
    const integrity = record.match(/\bintegrity:\s*([^,\s}]+)/)?.[1];
    if (integrity !== source.integrity) {
      errors.push(`${asset.id} package integrity does not match pnpm-lock.yaml.`);
    }
  }

  return errors;
}

export function validateAssetFingerprints(inventory, fingerprintResults) {
  const errors = [];
  const fingerprintsById = new Map(fingerprintResults.map((result) => [result.id, result]));

  for (const asset of Array.isArray(inventory?.assets) ? inventory.assets : []) {
    const expected = asset?.source?.sha256;
    if (typeof expected !== 'string') continue;

    const result = fingerprintsById.get(asset.id);
    if (!result) {
      errors.push(`${asset.id} source and distribution fingerprints could not be calculated.`);
      continue;
    }
    if (result.sourceSha256 !== expected) {
      errors.push(`${asset.id} source SHA-256 changed; review and update its provenance record.`);
    }
    if (
      !Array.isArray(result.distributionSha256) ||
      result.distributionSha256.length === 0 ||
      result.distributionSha256.some((digest) => digest !== expected)
    ) {
      errors.push(`${asset.id} production artifact SHA-256 differs from its source.`);
    }
  }

  return errors;
}

function hashSha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function readSourceValue(root, location, packagePath) {
  const [filePath, pointer] = location.split('#');
  let sourcePath;
  if (filePath.startsWith('npm:')) {
    const packageName = filePath.slice('npm:'.length);
    if (
      packageName.length === 0 ||
      packageName.startsWith('/') ||
      packageName.split(/[\\/]/).includes('..') ||
      typeof packagePath !== 'string' ||
      packagePath.length === 0 ||
      packagePath.startsWith('/') ||
      packagePath.split(/[\\/]/).includes('..')
    ) {
      throw new Error('npm package source path is invalid');
    }
    sourcePath = join(root, 'node_modules', packageName, packagePath);
  } else {
    if (filePath.startsWith('/') || filePath.split('/').includes('..')) {
      throw new Error('source path is outside the repository root');
    }
    sourcePath = join(root, filePath);
  }

  if (!existsSync(sourcePath)) throw new Error(`source file is missing: ${filePath}`);

  const content = readFileSync(sourcePath);
  if (pointer === undefined) return content;

  const sourceDocument = JSON.parse(content.toString('utf8'));
  const value = getJsonPointerValue(sourceDocument, pointer);
  if (typeof value !== 'string') throw new Error(`source pointer is missing: ${location}`);
  return Buffer.from(value, 'utf8');
}

function getFingerprintResults(inventory, root, distPath, distributedFiles, manifest) {
  const errors = [];
  const results = [];

  for (const asset of Array.isArray(inventory?.assets) ? inventory.assets : []) {
    if (typeof asset?.source?.sha256 !== 'string') continue;

    try {
      const sourceSha256 = hashSha256(
        readSourceValue(root, asset.source.location, asset.source.packagePath),
      );
      const distributionSha256 = [];

      for (const distributionPath of asset.distributionPaths) {
        const pointerSeparator = distributionPath.indexOf('#');
        if (pointerSeparator !== -1) {
          const filePath = distributionPath.slice(0, pointerSeparator);
          const pointer = distributionPath.slice(pointerSeparator + 1);
          const value =
            filePath === 'manifest.json' ? getJsonPointerValue(manifest, pointer) : undefined;
          if (typeof value !== 'string') {
            throw new Error(`production manifest pointer is missing: ${distributionPath}`);
          }
          distributionSha256.push(hashSha256(Buffer.from(value, 'utf8')));
          continue;
        }

        const matches = distributedFiles.filter((file) =>
          matchesPathPattern(distributionPath, file),
        );
        for (const file of matches) {
          distributionSha256.push(hashSha256(readFileSync(join(distPath, file))));
        }
      }

      results.push({ id: asset.id, sourceSha256, distributionSha256 });
    } catch (error) {
      errors.push(`${asset.id} fingerprint verification failed: ${error.message}.`);
    }
  }

  return { errors, results };
}

function listFiles(directory, root = directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listFiles(path, root);
    if (!entry.isFile()) return [];
    return [relative(root, path).split(sep).join('/')];
  });
}

function main() {
  const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  const inventoryPath = join(root, 'public', 'ASSET_PROVENANCE.json');
  const distPath = join(root, 'dist');
  const manifestPath = join(distPath, 'manifest.json');
  const distInventoryPath = join(distPath, 'ASSET_PROVENANCE.json');
  const lockfilePath = join(root, 'pnpm-lock.yaml');

  for (const [label, path] of [
    ['asset inventory', inventoryPath],
    ['production build directory', distPath],
    ['production manifest', manifestPath],
    ['distributed asset inventory', distInventoryPath],
    ['dependency lockfile', lockfilePath],
  ]) {
    if (!existsSync(path)) {
      console.error(`[check-asset-provenance] Missing ${label}: ${path}`);
      process.exitCode = 1;
      return;
    }
  }

  const inventoryText = readFileSync(inventoryPath, 'utf8');
  const distInventoryText = readFileSync(distInventoryPath, 'utf8');
  if (inventoryText !== distInventoryText) {
    console.error('[check-asset-provenance] Distributed inventory differs from its source.');
    process.exitCode = 1;
    return;
  }

  let inventory;
  let manifest;
  let lockfileText;
  try {
    inventory = JSON.parse(inventoryText);
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    lockfileText = readFileSync(lockfilePath, 'utf8');
  } catch (error) {
    console.error(
      `[check-asset-provenance] Could not parse inventory or manifest: ${error.message}`,
    );
    process.exitCode = 1;
    return;
  }

  const files = listFiles(distPath);
  const errors = [
    ...validateAssetInventory(inventory, files, manifest),
    ...validatePackageLockReferences(inventory, lockfileText),
  ];
  const fingerprintResults = getFingerprintResults(inventory, root, distPath, files, manifest);
  errors.push(
    ...fingerprintResults.errors,
    ...validateAssetFingerprints(inventory, fingerprintResults.results),
  );
  if (errors.length > 0) {
    for (const error of errors) console.error(`[check-asset-provenance] ${error}`);
    process.exitCode = 1;
    return;
  }

  const mediaCount = files.filter(isMediaFile).length;
  const incompleteCount = inventory.assets.filter(
    (asset) => asset.license.status !== 'verified',
  ).length;
  console.log(
    `[check-asset-provenance] Matched ${mediaCount} production media files, checked source/artifact SHA-256 and package lock integrity, and verified PWA manifest references. ${incompleteCount} records remain explicitly partial or unresolved.`,
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
