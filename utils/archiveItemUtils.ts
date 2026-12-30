import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { yearOfWork } from './itemFacts';

/**
 * Converts full archive metadata into the lightweight summary shape used by
 * cards, lists, and modal headers. Useful when only an identifier is available
 * (e.g. restoring a modal from a deep link).
 */
export function toArchiveItemSummary(metadata: ArchiveMetadata): ArchiveItemSummary {
  const { metadata: meta } = metadata;
  return {
    identifier: meta.identifier,
    title: meta.title,
    creator: meta.creator,
    uploader: meta.uploader,
    publicdate: meta.publicdate,
    year: yearOfWork(meta),
    emulator: meta.emulator,
    mediatype: meta.mediatype,
    language: meta.language,
    collection: meta.collection,
    'access-restricted-item': meta['access-restricted-item'],
  };
}
