import { describe, expect, it } from 'vitest';
import {
  validateAssetFingerprints,
  validateAssetInventory,
  validatePackageLockReferences,
} from '../../scripts/check-asset-provenance.mjs';

const asset = {
  id: 'pwa-screenshot',
  kind: 'pwa-screenshot',
  identity: 'PWA screenshot',
  source: {
    location: 'public/screenshots/screenshot.png',
    version: null,
    integrity: null,
    sha256: 'a'.repeat(64),
    authoritativeSource: null,
  },
  distributionPaths: ['screenshots/screenshot.png'],
  targets: ['web', 'pwa'],
  confidence: 'low',
  decision: 'Retain provisionally.',
  license: {
    status: 'unresolved',
    spdxExpression: null,
    copyright: null,
    attributionRequirements: 'Unknown.',
    redistribution: 'Unknown.',
    modification: 'Unknown.',
    trademark: 'Unknown.',
    evidence: ['Rights have not been established.'],
    openQuestions: ['Who owns the screenshot contents?'],
  },
};

const manifest = {
  icons: [],
  screenshots: [{ src: './screenshots/screenshot.png' }],
  shortcuts: [],
};

describe('asset provenance inventory validation', () => {
  it('accepts explicitly unresolved media when every production file is inventoried', () => {
    const errors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset] },
      ['manifest.json', 'screenshots/screenshot.png'],
      manifest,
    );

    expect(errors).toEqual([]);
  });

  it('requires an authoritative HTTPS source before verifying asset rights', () => {
    const verifiedAsset = {
      ...asset,
      license: {
        ...asset.license,
        status: 'verified',
        spdxExpression: 'OFL-1.1',
        openQuestions: [],
      },
    };
    const errors = validateAssetInventory(
      { schemaVersion: 1, assets: [verifiedAsset] },
      ['manifest.json', 'screenshots/screenshot.png'],
      manifest,
    );
    const sourcedErrors = validateAssetInventory(
      {
        schemaVersion: 1,
        assets: [
          {
            ...verifiedAsset,
            source: {
              ...verifiedAsset.source,
              authoritativeSource:
                'https://github.com/fontsource/font-files/tree/02b28c06b126c852a5b966b44aef777ca923f6f6/fonts/variable/inter',
            },
          },
        ],
      },
      ['manifest.json', 'screenshots/screenshot.png'],
      manifest,
    );
    const insecureErrors = validateAssetInventory(
      {
        schemaVersion: 1,
        assets: [
          {
            ...verifiedAsset,
            source: {
              ...verifiedAsset.source,
              authoritativeSource: 'http://github.com/fontsource/font-files',
            },
          },
        ],
      },
      ['manifest.json', 'screenshots/screenshot.png'],
      manifest,
    );
    const relativeErrors = validateAssetInventory(
      {
        schemaVersion: 1,
        assets: [
          {
            ...verifiedAsset,
            source: {
              ...verifiedAsset.source,
              authoritativeSource: 'fontsource/font-files',
            },
          },
        ],
      },
      ['manifest.json', 'screenshots/screenshot.png'],
      manifest,
    );

    expect(errors).toContain(
      'pwa-screenshot must provide an absolute HTTPS authoritative source when its license is verified.',
    );
    expect(sourcedErrors).toEqual([]);
    expect(insecureErrors).toContain(
      'pwa-screenshot must provide an absolute HTTPS authoritative source when its license is verified.',
    );
    expect(relativeErrors).toContain(
      'pwa-screenshot must provide an absolute HTTPS authoritative source when its license is verified.',
    );
  });

  it('rejects new production media that has no inventory record', () => {
    const errors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset] },
      ['manifest.json', 'screenshots/screenshot.png', 'images/new-image.webp'],
      manifest,
    );

    expect(errors).toContain('Uninventoried production media file: images/new-image.webp.');
  });

  it('rejects new production BMP files that have no inventory record', () => {
    const errors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset] },
      ['manifest.json', 'screenshots/screenshot.png', 'images/new-image.bmp'],
      manifest,
    );

    expect(errors).toContain('Uninventoried production media file: images/new-image.bmp.');
  });

  it('rejects null manifest asset collections', () => {
    const errors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset] },
      ['manifest.json', 'screenshots/screenshot.png'],
      { ...manifest, icons: null, screenshots: null, shortcuts: null },
    );

    expect(errors).toContain('manifest.json icons must be an array.');
    expect(errors).toContain('manifest.json screenshots must be an array.');
    expect(errors).toContain('manifest.json shortcuts must be an array.');
  });

  it('rejects manifest assets with an empty src', () => {
    const errors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset] },
      ['manifest.json', 'screenshots/screenshot.png'],
      {
        ...manifest,
        icons: [{ src: '' }],
        shortcuts: [{ icons: [{ src: '' }] }],
      },
    );

    expect(errors).toContain('manifest.json icons[0].src must not be empty.');
    expect(errors).toContain('manifest.json shortcuts[0].icons[0].src must not be empty.');
  });

  it('requires inventory ownership for local manifest assets regardless of extension', () => {
    const extensionlessManifest = {
      ...manifest,
      icons: [{ src: './icons/extensionless-icon' }],
    };
    const distributedFiles = [
      'manifest.json',
      'screenshots/screenshot.png',
      'icons/extensionless-icon',
    ];
    const missingErrors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset] },
      distributedFiles,
      extensionlessManifest,
    );

    expect(missingErrors).toContain('PWA manifest asset is not inventoried: /icons/0/src.');

    const extensionlessIcon = {
      ...asset,
      id: 'extensionless-pwa-icon',
      kind: 'pwa-icon',
      identity: 'Extensionless PWA icon',
      source: {
        ...asset.source,
        location: 'public/icons/extensionless-icon',
        sha256: 'b'.repeat(64),
      },
      distributionPaths: ['icons/extensionless-icon'],
    };
    const inventoriedErrors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset, extensionlessIcon] },
      distributedFiles,
      extensionlessManifest,
    );

    expect(inventoriedErrors).toEqual([]);
  });

  it('requires embedded SVG manifest assets to have an explicit inventory path', () => {
    const svgManifest = {
      ...manifest,
      icons: [{ src: 'data:image/svg+xml;base64,PHN2Zy8+' }],
    };
    const errors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset] },
      ['manifest.json', 'screenshots/screenshot.png'],
      svgManifest,
    );

    expect(errors).toContain('Uninventoried embedded PWA manifest asset: /icons/0/src.');
  });

  it('accepts an embedded SVG manifest asset with an explicit inventory path', () => {
    const svgManifest = {
      ...manifest,
      icons: [{ src: 'data:image/svg+xml;base64,PHN2Zy8+' }],
    };
    const embeddedIcon = {
      ...asset,
      id: 'embedded-pwa-icon',
      kind: 'pwa-manifest-icon',
      identity: 'Embedded PWA manifest icon',
      source: {
        ...asset.source,
        location: 'public/manifest.json#/icons/0/src',
        sha256: 'b'.repeat(64),
      },
      distributionPaths: ['manifest.json#/icons/0/src'],
    };
    const errors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset, embeddedIcon] },
      ['manifest.json', 'screenshots/screenshot.png'],
      svgManifest,
    );

    expect(errors).toEqual([]);
  });

  it('rejects an SPDX assertion for a record whose rights are unresolved', () => {
    const errors = validateAssetInventory(
      {
        schemaVersion: 1,
        assets: [
          {
            ...asset,
            license: { ...asset.license, spdxExpression: 'Apache-2.0' },
          },
        ],
      },
      ['manifest.json', 'screenshots/screenshot.png'],
      manifest,
    );

    expect(errors).toContain(
      'pwa-screenshot must not assert an SPDX expression while its license is unresolved.',
    );
  });

  it('rejects source or production bytes that drift from their recorded SHA-256', () => {
    const errors = validateAssetFingerprints({ assets: [asset] }, [
      {
        id: 'pwa-screenshot',
        sourceSha256: 'b'.repeat(64),
        distributionSha256: ['b'.repeat(64)],
      },
    ]);

    expect(errors).toContain(
      'pwa-screenshot source SHA-256 changed; review and update its provenance record.',
    );
    expect(errors).toContain('pwa-screenshot production artifact SHA-256 differs from its source.');
  });

  it('pins npm asset provenance to the exact lockfile integrity', () => {
    const packageAsset = {
      id: 'inter-font',
      source: {
        location: 'npm:@fontsource-variable/inter',
        version: '5.3.0',
        integrity: 'sha512-cGFja2FnZS1pbnRlZ3JpdHk=',
      },
    };
    const validLockfileRecord =
      "'@fontsource-variable/inter@5.3.0':\n    resolution: {integrity: sha512-cGFja2FnZS1pbnRlZ3JpdHk=}";

    expect(validatePackageLockReferences({ assets: [packageAsset] }, validLockfileRecord)).toEqual(
      [],
    );
    expect(
      validatePackageLockReferences(
        { assets: [packageAsset] },
        "'@fontsource-variable/inter@5.3.1':\n    resolution: {integrity: sha512-other}",
      ),
    ).toContain(
      'inter-font package version is missing from pnpm-lock.yaml: @fontsource-variable/inter@5.3.0.',
    );
    expect(
      validatePackageLockReferences(
        { assets: [packageAsset] },
        "'@fontsource-variable/inter@5.3.0':\n    resolution: {integrity: sha512-b3RoZXI=}",
      ),
    ).toContain('inter-font package integrity does not match pnpm-lock.yaml.');
    expect(
      validatePackageLockReferences(
        {
          assets: [
            {
              ...packageAsset,
              source: { ...packageAsset.source, integrity: 'sha512-cGFj' },
            },
          ],
        },
        validLockfileRecord,
      ),
    ).toContain('inter-font package integrity does not match pnpm-lock.yaml.');
  });
});
