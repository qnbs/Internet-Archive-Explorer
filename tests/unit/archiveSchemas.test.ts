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

  const RECORD = {
    identifier: 'odd-find',
    title: 'Title',
    publicdate: '2020-01-01',
    mediatype: 'texts',
  };
  it.each([
    ['a list as title', { title: ['First', 'Second'] }, { title: 'First' }],
    ['an empty list as title', { title: [] }, { title: 'odd-find' }],
    ['no title', { title: undefined }, { title: 'odd-find' }],
    ['spaces as title', { title: '  ' }, { title: 'odd-find' }],
    ['a number as title', { title: 1984 }, { title: '1984' }],
    ['no date of upload', { publicdate: undefined }, { publicdate: '' }],
    ['a list as date of upload', { publicdate: ['2001', '2002'] }, { publicdate: '2001' }],
    [
      'several licenses',
      { licenseurl: ['https://one', 'https://two'] },
      { licenseurl: 'https://one' },
    ],
    ['several dates', { date: ['1928', '1929'] }, { date: '1928' }],
    ['several years', { year: ['1928', '1929'] }, { year: '1928' }],
    ['a number as year', { year: 1928 }, { year: '1928' }],
    ['several uploaders', { uploader: ['a@example.org', 'b'] }, { uploader: 'a@example.org' }],
    ['several notes on rights', { rights: ['Free', 'Really'] }, { rights: 'Free' }],
    ['an odd creator', { creator: { name: 'x' } }, { creator: undefined }],
    ['a creator list with a gap', { creator: ['One', null] }, { creator: ['One'] }],
    ['a number as description', { description: 7 }, { description: '7' }],
    ['one language', { language: 'ger' }, { language: 'ger' }],
    ['a number as language', { language: 42 }, { language: undefined }],
    ['an odd lock', { 'access-restricted-item': 'maybe' }, { 'access-restricted-item': undefined }],
  ])('shows a find with %s', (_name, odd, expected) => {
    const data = { metadata: { ...RECORD, ...odd }, files: [] };
    expect(archiveMetadataSchema.parse(data).metadata).toMatchObject(expected);
  });

  it.each([
    ['true', 'true'],
    [['true'], 'true'],
    [['false', 'true'], 'true'],
    [true, 'true'],
    ['false', 'false'],
    [['false'], 'false'],
  ])('never loses that a find or a file is locked, given as %j', (lock, expected) => {
    const metadata = { ...RECORD, 'access-restricted-item': lock };
    const files = [{ name: 'book.txt', source: 'original', private: lock }];
    const record = archiveMetadataSchema.parse({ metadata, files });
    expect(record.metadata['access-restricted-item']).toBe(expected);
    expect(String(record.files[0]?.private)).toBe(expected);
    const docs = [{ identifier: 'a', 'access-restricted-item': lock }];
    const found = archiveSearchResponseSchema.parse({ response: { numFound: 1, start: 0, docs } });
    expect(found.response.docs[0]?.['access-restricted-item']).toBe(expected);
  });

  it('shows a find whose files, reviews or similar finds are odd', () => {
    const files = [
      { name: 'one.mp3', source: 'original', title: ['Part', 'One'], length: ['60'], track: null },
      { name: 'two.mp3', title: 2 },
      { source: 'original' },
      null,
    ];
    const odd = archiveMetadataSchema.parse({
      metadata: RECORD,
      files,
      reviews: 'none',
      similars: [],
    });
    expect(odd.files).toMatchObject([
      { name: 'one.mp3', title: 'Part', length: '60', track: undefined },
      { name: 'two.mp3', source: '', title: '2' },
    ]);
    expect(odd.reviews).toBeUndefined();
    expect(archiveMetadataSchema.safeParse({ metadata: {}, files: [] }).success).toBe(false);
  });

  it('keeps a search result with several dates, uploaders or an empty title', () => {
    const docs = [
      {
        identifier: 'a',
        title: '',
        publicdate: ['2001', '2002'],
        uploader: ['x', 'y'],
        creator: {},
      },
      {
        identifier: 'b',
        year: [1928, 1929],
        reviewdate: ['2003'],
        reviewer: ['One', null, 'Three'],
      },
    ];
    const result = archiveSearchResponseSchema.parse({ response: { numFound: 2, start: 0, docs } });
    expect(result.response.docs).toMatchObject([
      { title: 'a', publicdate: '2001', uploader: 'x', creator: undefined },
      { title: 'b', year: '1928', reviewdate: '2003', reviewer: ['One', '', 'Three'] },
    ]);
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
