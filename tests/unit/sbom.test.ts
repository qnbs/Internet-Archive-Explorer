import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { validateLockfileSbom } from '../../scripts/check-lockfile-sbom.mjs';

const lockfileSha256 = 'a'.repeat(64);
const expectedPackageSetSha256 = createHash('sha256')
  .update('pkg:npm/example@1.2.3\n')
  .digest('hex');

function createSbom() {
  return {
    spdxVersion: 'SPDX-2.3',
    dataLicense: 'CC0-1.0',
    documentNamespace: 'https://example.invalid/sbom',
    creationInfo: {
      creators: ['Tool: syft-1.57.2'],
    },
    packages: [
      {
        SPDXID: 'SPDXRef-DocumentRoot-Lockfile',
        name: 'internet-archive-explorer-lockfile',
        versionInfo: '1.0.0',
        primaryPackagePurpose: 'FILE',
        licenseDeclared: 'NOASSERTION',
        licenseConcluded: 'NOASSERTION',
      },
      {
        SPDXID: 'SPDXRef-Package-example',
        name: 'example',
        versionInfo: '1.2.3',
        licenseDeclared: 'NOASSERTION',
        licenseConcluded: 'NOASSERTION',
        externalRefs: [
          {
            referenceCategory: 'PACKAGE-MANAGER',
            referenceType: 'purl',
            referenceLocator: 'pkg:npm/example@1.2.3',
          },
        ],
      },
    ],
    files: [
      {
        SPDXID: 'SPDXRef-File-pnpm-lock',
        fileName: 'pnpm-lock.yaml',
        checksums: [{ algorithm: 'SHA256', checksumValue: lockfileSha256 }],
      },
    ],
    relationships: [
      {
        spdxElementId: 'SPDXRef-DOCUMENT',
        relatedSpdxElement: 'SPDXRef-DocumentRoot-Lockfile',
        relationshipType: 'DESCRIBES',
      },
      {
        spdxElementId: 'SPDXRef-Package-example',
        relatedSpdxElement: 'SPDXRef-DocumentRoot-Lockfile',
        relationshipType: 'DEPENDENCY_OF',
      },
    ],
  };
}

function getExamplePackage(sbom: ReturnType<typeof createSbom>) {
  const examplePackage = sbom.packages.find((pkg) => pkg.name === 'example');
  if (!examplePackage) {
    throw new Error('Test SBOM is missing the example package.');
  }
  return examplePackage;
}

function getExamplePurlReference(sbom: ReturnType<typeof createSbom>) {
  const purlReference = getExamplePackage(sbom).externalRefs?.find(
    (reference) => reference.referenceType === 'purl',
  );
  if (!purlReference) {
    throw new Error('Test SBOM is missing the example PURL.');
  }
  return purlReference;
}

function getDependencyRelationship(sbom: ReturnType<typeof createSbom>) {
  const dependency = sbom.relationships.find(
    (relationship) => relationship.relationshipType === 'DEPENDENCY_OF',
  );
  if (!dependency) {
    throw new Error('Test SBOM is missing the dependency relationship.');
  }
  return dependency;
}

function getLockfileFile(sbom: ReturnType<typeof createSbom>) {
  const lockfile = sbom.files.find((file) => file.fileName === 'pnpm-lock.yaml');
  if (!lockfile) {
    throw new Error('Test SBOM is missing the lockfile entry.');
  }
  return lockfile;
}

function getDocumentDescribesRelationship(sbom: ReturnType<typeof createSbom>) {
  const describes = sbom.relationships.find(
    (relationship) =>
      relationship.spdxElementId === 'SPDXRef-DOCUMENT' &&
      relationship.relationshipType === 'DESCRIBES',
  );
  if (!describes) {
    throw new Error('Test SBOM is missing its document description relationship.');
  }
  return describes;
}

describe('lockfile SBOM validation', () => {
  it('accepts SPDX 2.3 with npm PURLs and preserves NOASSERTION', () => {
    expect(validateLockfileSbom(createSbom(), lockfileSha256, '1.57.2')).toEqual({
      packageCount: 2,
      npmPackageCount: 1,
      npmPackageSetSha256: expectedPackageSetSha256,
      relationshipCount: 2,
      dependencyRelationshipCount: 1,
      declaredNoAssertionCount: 2,
      concludedNoAssertionCount: 2,
    });
  });

  it('rejects a lockfile checksum that does not match the checked-out source', () => {
    expect(() => validateLockfileSbom(createSbom(), 'b'.repeat(64), '1.57.2')).toThrow(
      'SBOM pnpm-lock.yaml SHA-256 does not match the checked-out lockfile.',
    );
  });

  it('rejects packages without an npm PURL', () => {
    const sbom = createSbom();
    getExamplePackage(sbom).externalRefs = [];

    expect(() => validateLockfileSbom(sbom, lockfileSha256, '1.57.2')).toThrow(
      'Package must have exactly one npm PURL matching its name and version: example.',
    );
  });

  it('rejects npm PURLs that do not match their package name or version', () => {
    for (const purl of ['pkg:npm/other@1.2.3', 'pkg:npm/example@9.9.9']) {
      const sbom = createSbom();
      getExamplePurlReference(sbom).referenceLocator = purl;

      expect(() => validateLockfileSbom(sbom, lockfileSha256, '1.57.2')).toThrow(
        'Package must have exactly one npm PURL matching its name and version: example.',
      );
    }
  });

  it('rejects missing license metadata instead of accepting an empty value', () => {
    const sbom = createSbom();
    getExamplePackage(sbom).licenseDeclared = '';

    expect(() => validateLockfileSbom(sbom, lockfileSha256, '1.57.2')).toThrow(
      'Declared license is missing: example.',
    );
  });

  it('rejects an asserted declared license in the un-enriched scan', () => {
    const sbom = createSbom();
    getExamplePackage(sbom).licenseDeclared = 'MIT';

    expect(() => validateLockfileSbom(sbom, lockfileSha256, '1.57.2')).toThrow(
      'Declared license must remain NOASSERTION: example.',
    );
  });

  it('rejects an asserted concluded license in the un-enriched scan', () => {
    const sbom = createSbom();
    getExamplePackage(sbom).licenseConcluded = 'MIT';

    expect(() => validateLockfileSbom(sbom, lockfileSha256, '1.57.2')).toThrow(
      'Concluded license must remain NOASSERTION: example.',
    );
  });

  it('rejects SBOMs that contain only descriptive relationships and no dependency edges', () => {
    const sbom = createSbom();
    sbom.relationships = sbom.relationships.filter(
      (relationship) => relationship.relationshipType !== 'DEPENDENCY_OF',
    );

    expect(() => validateLockfileSbom(sbom, lockfileSha256, '1.57.2')).toThrow(
      'SBOM has no dependency relationships.',
    );
  });

  it('rejects duplicate SPDX identifiers across packages and files', () => {
    const sbom = createSbom();
    getLockfileFile(sbom).SPDXID = getExamplePackage(sbom).SPDXID;

    expect(() => validateLockfileSbom(sbom, lockfileSha256, '1.57.2')).toThrow(
      'Duplicate SPDX element identifier: SPDXRef-Package-example.',
    );
  });

  it('requires the document root target to be a package', () => {
    const sbom = createSbom();
    getDocumentDescribesRelationship(sbom).relatedSpdxElement = getLockfileFile(sbom).SPDXID;

    expect(() => validateLockfileSbom(sbom, lockfileSha256, '1.57.2')).toThrow(
      'SBOM must describe exactly one lockfile root package.',
    );
  });

  it('rejects relationships that point to an unknown SPDX element', () => {
    const sbom = createSbom();
    getDependencyRelationship(sbom).relatedSpdxElement = 'SPDXRef-Missing';

    expect(() => validateLockfileSbom(sbom, lockfileSha256, '1.57.2')).toThrow(
      'SPDX relationship refers to an unknown element.',
    );
  });

  it('rejects output from a different Syft version', () => {
    expect(() => validateLockfileSbom(createSbom(), lockfileSha256, '1.58.0')).toThrow(
      'SPDX creation information must identify Syft 1.58.0.',
    );
  });
});
