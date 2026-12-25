import { useAtom, useSetAtom } from 'jotai';
import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { activeViewAtom } from '@/store/app';
import {
  addSearchHistoryAtom,
  profileSearchQueryAtom,
  searchNavigationPendingAtom,
  searchQueryAtom,
  uploaderHubSearchQueryAtom,
} from '@/store/search';
import { CloseIcon } from './Icons';
import { Icon } from './icons/Icon';

export const SearchBar: React.FC = () => {
  const [activeView, setActiveView] = useAtom(activeViewAtom);
  const { t } = useLanguage();

  const [globalSearch, setGlobalSearch] = useAtom(searchQueryAtom);
  const [profileSearch, setProfileSearch] = useAtom(profileSearchQueryAtom);
  const [hubSearch, setHubSearch] = useAtom(uploaderHubSearchQueryAtom);
  const setSearchNavigationPending = useSetAtom(searchNavigationPendingAtom);
  const addSearchHistory = useSetAtom(addSearchHistoryAtom);

  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    switch (activeView) {
      case 'uploaderDetail':
      case 'myArchive':
        setInputValue(profileSearch);
        break;
      case 'uploaderHub':
        setInputValue(hubSearch);
        break;
      default:
        setInputValue(globalSearch);
        break;
    }
  }, [activeView, globalSearch, hubSearch, profileSearch]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    switch (activeView) {
      case 'uploaderDetail':
      case 'myArchive':
        setProfileSearch(newValue);
        break;
      case 'uploaderHub':
        setHubSearch(newValue);
        break;
      default:
        setGlobalSearch(newValue);
        break;
    }
  };

  const handleClearSearch = () => {
    // The clear button is about to disappear and would take the focus with it.
    inputRef.current?.focus();
    setInputValue('');
    switch (activeView) {
      case 'uploaderDetail':
      case 'myArchive':
        setProfileSearch('');
        break;
      case 'uploaderHub':
        setHubSearch('');
        break;
      default:
        setGlobalSearch('');
        break;
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addSearchHistory(inputValue);
    if (
      activeView !== 'explore' &&
      activeView !== 'uploaderDetail' &&
      activeView !== 'myArchive' &&
      activeView !== 'uploaderHub'
    ) {
      setSearchNavigationPending(true);
      setActiveView('explore');
    }
  };

  const getPlaceholder = () => {
    switch (activeView) {
      case 'uploaderDetail':
        return t('uploaderDetail:searchInUploads');
      case 'myArchive':
        return t('myArchive:searchMyUploads');
      case 'uploaderHub':
        return t('uploaderHub:searchPlaceholder');
      default:
        return t('explorer:searchPlaceholder');
    }
  };

  return (
    <form
      onSubmit={handleSearchSubmit}
      role="search"
      className="flex h-12 w-full items-center gap-3 rounded-lg border-2 border-board bg-field pl-3.5 pr-1 focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-1 focus-within:outline-board md:h-11"
    >
      <label htmlFor="header-search" className="sr-only">
        {getPlaceholder()}
      </label>
      <Icon name="search" className="pointer-events-none h-5 w-5 text-soft" />

      <input
        ref={inputRef}
        id="header-search"
        type="search"
        enterKeyHint="search"
        value={inputValue}
        onChange={handleInputChange}
        placeholder={getPlaceholder()}
        className="h-full min-w-0 flex-1 bg-transparent text-ink placeholder-soft focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />

      {inputValue && (
        <button
          type="button"
          onClick={handleClearSearch}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-soft hover:bg-page hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-board"
          aria-label={t('common:clearSearch')}
        >
          <CloseIcon className="w-4 h-4 shrink-0" aria-hidden />
        </button>
      )}
    </form>
  );
};
