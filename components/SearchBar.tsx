import { useAtom, useAtomValue, useSetAtom, type WritableAtom } from 'jotai';
import { X } from 'lucide-react';
import type React from 'react';
import { useRef } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { activeViewAtom } from '@/store/app';
import { myArchiveProfileAtom } from '@/store/archive';
import { gameSearchTextAtom } from '@/store/games';
import {
  addSearchHistoryAtom,
  profileSearchQueryAtom,
  showResultsAtom,
  typeSearchAtom,
  uploaderHubSearchQueryAtom,
} from '@/store/search';
import type { View } from '@/types';
import { Icon } from './icons/Icon';

interface SearchTarget {
  text: WritableAtom<string, [string], void>;
  placeholder: string;
}

const PROFILE_TARGET = { text: profileSearchQueryAtom };

/** These areas search among their own things. Everywhere else the field searches the archive. */
const OWN_TARGETS: Partial<Record<View, SearchTarget>> = {
  uploaderDetail: { ...PROFILE_TARGET, placeholder: 'uploaderDetail:searchInUploads' },
  myArchive: { ...PROFILE_TARGET, placeholder: 'myArchive:searchMyUploads' },
  uploaderHub: { text: uploaderHubSearchQueryAtom, placeholder: 'uploaderHub:searchPlaceholder' },
  recroom: { text: gameSearchTextAtom, placeholder: 'recRoom:searchPlaceholder' },
};

const ARCHIVE_TARGET: SearchTarget = {
  text: typeSearchAtom,
  placeholder: 'explorer:searchPlaceholder',
};

export const SearchBar: React.FC = () => {
  const { t } = useLanguage();
  const activeView = useAtomValue(activeViewAtom);
  const hasAccount = useAtomValue(myArchiveProfileAtom) !== null;
  // Without an account there are no own uploads to search.
  const isEmptyArchive = activeView === 'myArchive' && !hasAccount;
  const ownTarget = isEmptyArchive ? undefined : OWN_TARGETS[activeView];
  const { text: textAtom, placeholder } = ownTarget ?? ARCHIVE_TARGET;
  const [text, setText] = useAtom(textAtom);
  const showResults = useSetAtom(showResultsAtom);
  const addSearchHistory = useSetAtom(addSearchHistoryAtom);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClearSearch = () => {
    // The clear button is about to disappear and would take the focus with it.
    inputRef.current?.focus();
    setText('');
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    addSearchHistory(text);
    if (!ownTarget) showResults();
  };

  return (
    <form
      onSubmit={handleSearchSubmit}
      role="search"
      className="flex h-12 w-full items-center gap-3 rounded-lg border-2 border-board bg-field pl-3.5 pr-1 focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-1 focus-within:outline-board md:[@media(pointer:fine)]:h-11"
    >
      <label htmlFor="header-search" className="sr-only">
        {t(placeholder)}
      </label>
      <Icon name="search" className="pointer-events-none h-5 w-5 text-soft" />

      <input
        ref={inputRef}
        id="header-search"
        type="search"
        enterKeyHint="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t(placeholder)}
        className="h-full min-w-0 flex-1 bg-transparent text-ink placeholder-soft focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />

      {text && (
        <button
          type="button"
          onClick={handleClearSearch}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-soft hover:bg-page hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-board md:[@media(pointer:fine)]:h-10 md:[@media(pointer:fine)]:w-10"
          aria-label={t('common:clearSearch')}
        >
          <X className="w-4 h-4 shrink-0" aria-hidden />
        </button>
      )}
    </form>
  );
};
