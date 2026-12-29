import { describe, expect, it } from 'vitest';
import {
  archiveMetadataSchema,
  archiveSearchResponseSchema,
  closestSnapshotSchema,
  extractedEntitiesSchema,
  imageAnalysisResultSchema,
  magicOrganizeResultSchema,
} from '@/types/archiveSchemas';

describe('archiveSchemas', () => {
  it('archiveSearchResponseSchema accepts a minimal valid search payload', () => {
    const result = archiveSearchResponseSchema.safeParse({
      response: {
        numFound: 1,
        start: 0,
        docs: [
          {
            identifier: 'x',
            title: 'Title',
            publicdate: '2020-01-01',
            mediatype: 'texts',
          },
        ],
      },
    });
    expect(result.success).toBe(true);
  });

  it('shows live concerts as audio and does not drop a whole list for one odd entry', () => {
    const docs = [
      { identifier: 'gd77-05-08', title: 'Live at Barton Hall', mediatype: 'etree' },
      { identifier: 'someone', title: 'Someone', mediatype: 'account' },
      { identifier: 'two-titles', title: ['First', 'Second'], mediatype: 'texts' },
      { identifier: 'no-title', mediatype: 'texts', downloads: 'many' },
    ];
    const result = archiveSearchResponseSchema.parse({ response: { numFound: 4, start: 0, docs } });
    expect(result.response.docs).toMatchObject([
      { mediatype: 'audio' },
      { mediatype: 'data' },
      { title: 'First' },
      { title: 'no-title', downloads: undefined },
    ]);

    const metadata = {
      identifier: 'gd77-05-08',
      title: 'Live',
      publicdate: '',
      mediatype: 'etree',
    };
    expect(archiveMetadataSchema.parse({ metadata, files: [] }).metadata.mediatype).toBe('audio');
  });

  it('archiveSearchResponseSchema rejects missing docs', () => {
    const result = archiveSearchResponseSchema.safeParse({
      response: { numFound: 0, start: 0 },
    });
    expect(result.success).toBe(false);
  });

  it('archiveMetadataSchema coerces null files to empty array', () => {
    const result = archiveMetadataSchema.safeParse({
      metadata: {
        identifier: 'x',
        title: 'T',
        publicdate: '2020-01-01',
        mediatype: 'texts',
      },
      files: null,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.files).toEqual([]);
    }
  });

  it('archiveMetadataSchema normalizes files missing format to an empty string', () => {
    const result = archiveMetadataSchema.safeParse({
      metadata: {
        identifier: 'audio-no-format',
        title: 'Audio Without Format',
        publicdate: '2020-01-01',
        mediatype: 'audio',
      },
      files: [{ name: 'tracks/01.mp3', source: 'original' }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.files[0]?.format).toBe('');
    }
  });

  it('closestSnapshotSchema accepts a copy, no copy, and nothing else', () => {
    const isValid = (value: unknown) => closestSnapshotSchema.safeParse(value).success;
    const closest = { status: '200', available: true, timestamp: '20100615232831' };
    expect(isValid({ url: 'example.com', archived_snapshots: { closest } })).toBe(true);
    expect(isValid({ url: 'example.com', archived_snapshots: {} })).toBe(true);
    expect(isValid({ archived_snapshots: { closest: { timestamp: 'x' } } })).toBe(false);
    expect(isValid([])).toBe(false);
  });

  it('extractedEntitiesSchema requires all entity arrays', () => {
    expect(
      extractedEntitiesSchema.safeParse({
        people: [],
        places: [],
        organizations: [],
        dates: [],
      }).success,
    ).toBe(true);
    expect(extractedEntitiesSchema.safeParse({ people: [] }).success).toBe(false);
  });

  it('imageAnalysisResultSchema requires non-empty description', () => {
    expect(imageAnalysisResultSchema.safeParse({ description: '', tags: [] }).success).toBe(false);
    expect(
      imageAnalysisResultSchema.safeParse({ description: 'A photo', tags: ['art'] }).success,
    ).toBe(true);
  });

  it('magicOrganizeResultSchema validates tags and collections', () => {
    const result = magicOrganizeResultSchema.safeParse({ tags: ['a'], collections: ['b'] });
    expect(result.success).toBe(true);
  });
});
