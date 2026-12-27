import { expect, it } from 'vitest';
import { archiveItemSummarySchema, archiveMetadataSchema } from '@/types/archiveSchemas';
import { libraryItemSchema, worksetDocumentSchema } from '@/types/backupSchemas';

it('preserves multilingual items independently of UI settings and accepts old backups', () => {
  const item = {
    identifier: 'sample',
    title: 'Book',
    publicdate: '',
    mediatype: 'texts',
    notes: '',
  };
  const saved = { ...item, tags: [], collections: [], addedAt: 0 };
  const language = ['ger', '日本語', 'pt-BR'];
  expect(libraryItemSchema.parse(saved).language).toBeUndefined();
  expect(libraryItemSchema.parse({ ...saved, language }).language).toEqual(language);
  expect(worksetDocumentSchema.parse({ ...item, worksetId: 'w', language }).language).toEqual(
    language,
  );
  expect(libraryItemSchema.parse({ ...saved, language: {} }).language).toBeUndefined();
  expect(
    libraryItemSchema.parse({ ...saved, language: ['German', 42, 'x'.repeat(600), '日本語'] })
      .language,
  ).toEqual(['German', '日本語']);
});

it('preserves valid language strings inside mixed or malformed Archive.org arrays', () => {
  const summary = archiveItemSummarySchema.parse({
    identifier: 'mixed-lang',
    title: 'Mixed',
    language: ['ger', null, 42, '日本語'],
  });
  expect(summary.language).toEqual(['ger', '日本語']);

  const meta = archiveMetadataSchema.parse({
    metadata: {
      identifier: 'mixed-lang',
      title: 'Mixed',
      publicdate: '2021-01-01',
      mediatype: 'texts',
      language: ['fre', {}, 'العربية'],
    },
    files: [],
  });
  expect(meta.metadata.language).toEqual(['fre', 'العربية']);
});
