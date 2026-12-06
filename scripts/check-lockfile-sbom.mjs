import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOCUMENT_ID = 'SPDXRef-DOCUMENT';

function assertCondition(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function isMatchingNpmPurl(referenceLocator, name, version) {
  const purlParts = /^pkg:npm\/(.+)@([^/]+)$/.exec(referenceLocator);
  if (!purlParts) {
    return false;
  }

  try {
    return (
      decodeURIComponent(purlParts[1]) === name && decodeURIComponent(purlParts[2]) === version
    );
  } catch {
    return false;
  }
}

function validateDocumentMetadata(sbom, syftVersion) {
  assertCondition(sbom.spdxVersion === 'SPDX-2.3', 'SBOM must use SPDX-2.3.');
  assertCondition(sbom.dataLicense === 'CC0-1.0', 'SPDX document data license must be CC0-1.0.');
  assertCondition(
    typeof sbom.documentNamespace === 'string' && sbom.documentNamespace.startsWith('https://'),
    'SPDX document namespace must be an HTTPS URI.',
  );
  assertCondition(
    isRecord(sbom.creationInfo) &&
      Array.isArray(sbom.creationInfo.creators) &&
      sbom.creationInfo.creators.includes(`Tool: syft-${syftVersion}`),
    `SPDX creation information must identify Syft ${syftVersion}.`,
  );
}

function registerSpdxId(spdxId, elementIds) {
  assertCondition(!elementIds.has(spdxId), `Duplicate SPDX element identifier: ${spdxId}.`);
  elementIds.add(spdxId);
}

function validatePackages(packages, elementIds) {
  const packageIds = new Set();
  let declaredNoAssertionCount = 0;
  let concludedNoAssertionCount = 0;
  for (const pkg of packages) {
    assertCondition(isRecord(pkg), 'Every SPDX package must be an object.');
    assertCondition(
      typeof pkg.SPDXID === 'string' && pkg.SPDXID.startsWith('SPDXRef-'),
      'Every package must have a valid SPDX identifier.',
    );
    registerSpdxId(pkg.SPDXID, elementIds);
    packageIds.add(pkg.SPDXID);
    assertCondition(
      typeof pkg.name === 'string' && pkg.name.length > 0,
      'Package name is missing.',
    );
    assertCondition(
      typeof pkg.versionInfo === 'string' && pkg.versionInfo.length > 0,
      `Package version is missing: ${pkg.name}.`,
    );
    assertCondition(
      typeof pkg.licenseDeclared === 'string' && pkg.licenseDeclared.length > 0,
      `Declared license is missing: ${pkg.name}.`,
    );
    assertCondition(
      typeof pkg.licenseConcluded === 'string' && pkg.licenseConcluded.length > 0,
      `Concluded license is missing: ${pkg.name}.`,
    );
    assertCondition(
      pkg.licenseDeclared === 'NOASSERTION',
      `Declared license must remain NOASSERTION: ${pkg.name}.`,
    );
    assertCondition(
      pkg.licenseConcluded === 'NOASSERTION',
      `Concluded license must remain NOASSERTION: ${pkg.name}.`,
    );
    declaredNoAssertionCount += Number(pkg.licenseDeclared === 'NOASSERTION');
    concludedNoAssertionCount += Number(pkg.licenseConcluded === 'NOASSERTION');
  }

  return { packageIds, declaredNoAssertionCount, concludedNoAssertionCount };
}

function validateFiles(files, expectedLockfileSha256, elementIds) {
  const fileIds = new Set();
  const lockfileEntries = files.filter((file) => file?.fileName === 'pnpm-lock.yaml');
  assertCondition(
    lockfileEntries.length === 1,
    'SBOM must describe exactly one pnpm-lock.yaml file.',
  );
  for (const file of files) {
    assertCondition(
      isRecord(file) && typeof file.SPDXID === 'string' && file.SPDXID.startsWith('SPDXRef-'),
      'Every SPDX file must have a valid SPDX identifier.',
    );
    registerSpdxId(file.SPDXID, elementIds);
    fileIds.add(file.SPDXID);
  }
  const lockfileSha256 = lockfileEntries[0].checksums?.find(
    (checksum) => checksum?.algorithm === 'SHA256',
  )?.checksumValue;
  assertCondition(
    lockfileSha256 === expectedLockfileSha256,
    'SBOM pnpm-lock.yaml SHA-256 does not match the checked-out lockfile.',
  );

  return fileIds;
}

function getDescribedPackageIds(relationships, packageIds) {
  const describedPackageIds = new Set(
    relationships
      .filter(
        (relationship) =>
          relationship?.spdxElementId === DOCUMENT_ID &&
          relationship?.relationshipType === 'DESCRIBES',
      )
      .map((relationship) => relationship.relatedSpdxElement),
  );
  assertCondition(
    describedPackageIds.size === 1 && packageIds.has([...describedPackageIds][0]),
    'SBOM must describe exactly one lockfile root package.',
  );

  return describedPackageIds;
}

function getNpmPurls(packages, describedPackageIds) {
  let npmPackageCount = 0;
  const npmPurls = [];
  for (const pkg of packages) {
    if (describedPackageIds.has(pkg.SPDXID)) {
      continue;
    }

    const externalRefs = Array.isArray(pkg.externalRefs) ? pkg.externalRefs : [];
    const purlRefs = externalRefs.filter(
      (reference) =>
        reference?.referenceCategory === 'PACKAGE-MANAGER' &&
        reference?.referenceType === 'purl' &&
        typeof reference.referenceLocator === 'string',
    );
    assertCondition(
      purlRefs.length === 1 &&
        isMatchingNpmPurl(purlRefs[0].referenceLocator, pkg.name, pkg.versionInfo),
      `Package must have exactly one npm PURL matching its name and version: ${pkg.name}.`,
    );
    npmPurls.push(purlRefs[0].referenceLocator);
    npmPackageCount += 1;
  }
  assertCondition(npmPackageCount > 0, 'SBOM contains no npm packages.');
  assertCondition(new Set(npmPurls).size === npmPurls.length, 'SBOM contains duplicate npm PURLs.');

  return npmPurls;
}

function validateRelationships(relationships, knownIds) {
  for (const relationship of relationships) {
    assertCondition(
      isRecord(relationship) &&
        typeof relationship.spdxElementId === 'string' &&
        typeof relationship.relatedSpdxElement === 'string' &&
        typeof relationship.relationshipType === 'string' &&
        relationship.relationshipType.length > 0,
      'Every SPDX relationship must have valid identifiers and a relationship type.',
    );
    assertCondition(
      knownIds.has(relationship.spdxElementId) && knownIds.has(relationship.relatedSpdxElement),
      'SPDX relationship refers to an unknown element.',
    );
  }
}

export function validateLockfileSbom(sbom, expectedLockfileSha256, syftVersion) {
  assertCondition(isRecord(sbom), 'SBOM must be a JSON object.');
  validateDocumentMetadata(sbom, syftVersion);
  const { packages, files, relationships } = sbom;
  assertCondition(Array.isArray(packages) && packages.length > 0, 'SBOM has no packages.');
  assertCondition(Array.isArray(files), 'SPDX files must be an array.');
  assertCondition(Array.isArray(relationships), 'SPDX relationships must be an array.');
  assertCondition(
    relationships.some((relationship) => relationship?.relationshipType === 'DEPENDENCY_OF'),
    'SBOM has no dependency relationships.',
  );

  const elementIds = new Set([DOCUMENT_ID]);
  const packageMetadata = validatePackages(packages, elementIds);
  validateFiles(files, expectedLockfileSha256, elementIds);
  const describedPackageIds = getDescribedPackageIds(relationships, packageMetadata.packageIds);
  const npmPurls = getNpmPurls(packages, describedPackageIds);
  validateRelationships(relationships, elementIds);

  return {
    packageCount: packages.length,
    npmPackageCount: npmPurls.length,
    npmPackageSetSha256: sha256(`${npmPurls.sort().join('\n')}\n`),
    relationshipCount: relationships.length,
    dependencyRelationshipCount: relationships.filter(
      (relationship) => relationship.relationshipType === 'DEPENDENCY_OF',
    ).length,
    declaredNoAssertionCount: packageMetadata.declaredNoAssertionCount,
    concludedNoAssertionCount: packageMetadata.concludedNoAssertionCount,
  };
}

async function main() {
  const [sbomPath, provenancePath, sourceSha, syftVersion, syftArchiveSha256] =
    process.argv.slice(2);
  assertCondition(
    sbomPath && provenancePath && sourceSha && syftVersion && syftArchiveSha256,
    'Usage: node scripts/check-lockfile-sbom.mjs <sbom> <provenance> <source-sha> <syft-version> <syft-archive-sha256>',
  );
  assertCondition(/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(sourceSha), 'Source SHA is invalid.');
  assertCondition(/^\d+\.\d+\.\d+$/.test(syftVersion), 'Syft version is invalid.');
  assertCondition(/^[0-9a-f]{64}$/i.test(syftArchiveSha256), 'Syft archive SHA-256 is invalid.');

  const sbomBytes = await readFile(sbomPath);
  const lockfileBytes = await readFile('pnpm-lock.yaml');
  const sbom = JSON.parse(sbomBytes.toString('utf8'));
  const lockfileSha256 = sha256(lockfileBytes);
  const counts = validateLockfileSbom(sbom, lockfileSha256, syftVersion);
  const provenance = {
    schemaVersion: 1,
    scope: 'pnpm-lockfile',
    scopeDescription:
      'Full pnpm lockfile dependency graph, including development and test dependencies; not a browser-bundle or production-runtime inventory.',
    sourceSha,
    sourceFile: 'pnpm-lock.yaml',
    sourceFileSha256: lockfileSha256,
    generator: {
      name: 'Syft',
      version: syftVersion,
      archiveSha256: syftArchiveSha256,
    },
    format: sbom.spdxVersion,
    sbomFile: 'pnpm-lock.spdx.json',
    sbomSha256: sha256(sbomBytes),
    ...counts,
  };
  await writeFile(provenancePath, `${JSON.stringify(provenance, null, 2)}\n`, 'utf8');
  console.log(
    `Validated ${counts.npmPackageCount} npm packages and ${counts.dependencyRelationshipCount} dependency relationships; ${counts.declaredNoAssertionCount} declared and ${counts.concludedNoAssertionCount} concluded licenses remain NOASSERTION.`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
