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

  it('rejects new production media that has no inventory record', () => {
    const errors = validateAssetInventory(
      { schemaVersion: 1, assets: [asset] },
      ['manifest.json', 'screenshots/screenshot.png', 'images/new-image.webp'],
      manifest,
    );

    expect(errors).toContain('Uninventoried production media file: images/new-image.webp.');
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
        integrity: 'sha512-package-integrity',
      },
    };

    expect(
      validatePackageLockReferences(
        { assets: [packageAsset] },
        "'@fontsource-variable/inter@5.3.0':\n    resolution: {integrity: sha512-package-integrity}",
      ),
    ).toEqual([]);
    expect(
      validatePackageLockReferences(
        { assets: [packageAsset] },
        "'@fontsource-variable/inter@5.3.1':\n    resolution: {integrity: sha512-other}",
      ),
    ).toContain(
      'inter-font package version is missing from pnpm-lock.yaml: @fontsource-variable/inter@5.3.0.',
    );
  });
});
