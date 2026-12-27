import React from 'react';
import { FilterIcon, SearchIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import { UPLOADER_CATEGORIES } from '@/pages/uploaderData';
import type { UploaderCategory } from '@/types';

interface UploaderHubSidebarProps {
  query: string;
  setQuery: (q: string) => void;
  category: UploaderCategory | 'all';
  setCategory: (c: UploaderCategory | 'all') => void;
}

export const UploaderHubSidebar: React.FC<UploaderHubSidebarProps> = ({
  query,
  setQuery,
  category,
  setCategory,
}) => {
  const { t } = useLanguage();

  return (
    <aside className="bg-raised p-5 rounded-xl border border-line space-y-6 lg:sticky lg:top-20">
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-ink">
          <FilterIcon className="h-5 w-5 text-link" aria-hidden />
          {t('uploaderHub:filters.title')}
        </h2>
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-soft" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('uploaderHub:searchPlaceholder')}
            className="w-full min-h-11 bg-field border-2 border-edge focus:border-board rounded-lg py-2 pl-10 pr-4 text-ink placeholder-soft focus:outline-none transition-colors"
            aria-label={t('uploaderHub:searchPlaceholder')}
          />
        </div>
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold text-ink">
          {t('uploaderHub:filters.categories')}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory('all')}
            aria-pressed={category === 'all'}
            className="min-h-11 rounded-md border border-edge px-3 py-2 text-sm font-semibold text-ink hover:bg-raised focus-visible:outline focus-visible:outline-board aria-pressed:border-b-4 aria-pressed:border-b-stripe aria-pressed:bg-label aria-pressed:text-label-ink"
          >
            {t('uploaderHub:categories.all')}
          </button>
          {UPLOADER_CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
              className="min-h-11 rounded-md border border-edge px-3 py-2 text-sm font-semibold text-ink hover:bg-raised focus-visible:outline focus-visible:outline-board aria-pressed:border-b-4 aria-pressed:border-b-stripe aria-pressed:bg-label aria-pressed:text-label-ink"
            >
              {t(`uploaderHub:categories.${cat}`)}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};
