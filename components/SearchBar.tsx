import { useAtom, useSetAtom } from 'jotai';
import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { activeViewAtom } from '@/store/app';
import {
  addSearchHistoryAtom,
  profileSearchQueryAtom,
  searchNavigationPendingAtom,
  searchQueryAtom,
  uploaderHubSearchQueryAtom,
} from '@/store/search';
import { CloseIcon, SearchIcon } from './Icons';

export const SearchBar: React.FC = () => {
  const [activeView, setActiveView] = useAtom(activeViewAtom);
  const { t } = useLanguage();

  const [globalSearch, setGlobalSearch] = useAtom(searchQueryAtom);
  const [profileSearch, setProfileSearch] = useAtom(profileSearchQueryAtom);
  const [hubSearch, setHubSearch] = useAtom(uploaderHubSearchQueryAtom);
  const setSearchNavigationPending = useSetAtom(searchNavigationPendingAtom);
  const addSearchHistory = useSetAtom(addSearchHistoryAtom);

  const [inputValue, setInputValue] = useState('');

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
        if (activeView !== 'explore') {
          setSearchNavigationPending(true);
        }
        break;
    }
  };

  const handleClearSearch = () => {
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
        if (activeView !== 'explore') {
          setSearchNavigationPending(true);
        }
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
      className="w-full relative flex items-center bg-gray-100/50 dark:bg-gray-700/50 rounded-lg border border-transparent focus-within:border-accent-500 h-10 px-3 transition-colors"
    >
      <label htmlFor="header-search" className="sr-only">
        {getPlaceholder()}
      </label>
      <SearchIcon className="w-5 h-5 text-gray-400 dark:text-gray-500 pointer-events-none flex-shrink-0" />

      <input
        id="header-search"
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        placeholder={getPlaceholder()}
        className="flex-grow min-w-0 bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none ml-2"
      />

      {inputValue && (
        <button
          type="button"
          onClick={handleClearSearch}
          className="touch-target-min inline-flex items-center justify-center -mr-1 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ia-focus-visible-enhanced"
          aria-label={t('common:close')}
        >
          <CloseIcon className="w-4 h-4 shrink-0" aria-hidden />
        </button>
      )}
    </form>
  );
};
