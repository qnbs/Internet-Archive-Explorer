import type React from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { CacheAgeIndicator } from '@/components/ui/CacheAgeIndicator';
import { WhenNear } from '@/components/ui/WhenNear';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import type { ArchiveItemSummary, MediaType } from '@/types';
import type { ShelfSource } from '@/utils/shelves';
import { fitForShelf, fitToSuggest } from '@/utils/trust';

interface ShelfProps {
  title: string;
  source: ShelfSource;
  mediaType: MediaType;
  /** One line about what stands here. */
  note?: string;
  renderItem?: (item: ArchiveItemSummary) => React.ReactNode;
}

const LoadedShelf: React.FC<ShelfProps> = ({ title, source, mediaType, note, renderItem }) => {
  const { t, language } = useLanguage();
  const searchAndGo = useSearchAndGo();
  const { items, numFound, isLoading, error, refetch, offlineCachedAt } = useArchivalItems(
    source.query,
    15,
    source.sorts,
  );
  const { collection, language: shelfLanguage, isTrustedOnly } = source;
  const finds = isTrustedOnly ? fitToSuggest(items) : fitForShelf(items);
  // The archive renames and empties collections. A shelf without finds helps nobody.
  if (numFound === 0 || (items.length > 0 && finds.length === 0)) return null;

  return (
    <ContentCarousel
      title={title}
      note={note}
      items={finds}
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      viewMoreAction={
        collection
          ? () =>
              searchAndGo('', {
                collection,
                mediaType: new Set([mediaType]),
                ...(shelfLanguage ? { language: shelfLanguage } : {}),
              })
          : undefined
      }
      viewMoreLabel={
        numFound
          ? t('common:shelf.showAllCount', { formattedCount: numFound.toLocaleString(language) })
          : t('common:shelf.showAll')
      }
      headerAddon={
        offlineCachedAt ? <CacheAgeIndicator cacheTimeMs={offlineCachedAt} /> : undefined
      }
      renderItem={renderItem}
    />
  );
};

/** A collection of the archive as a labelled row. It is only asked for when it comes into view. */
export const Shelf: React.FC<ShelfProps> = (props) => (
  <WhenNear
    placeholder={
      <ContentCarousel title={props.title} note={props.note} items={[]} isLoading error={null} />
    }
  >
    <LoadedShelf {...props} />
  </WhenNear>
);
