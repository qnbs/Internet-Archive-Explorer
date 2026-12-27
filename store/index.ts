// This file serves as a central hub for exporting all Jotai atoms.
// This simplifies imports in components and avoids circular dependencies.

export {
  addAIArchiveEntryAtom,
  aiArchiveAtom,
  aiArchiveCountsAtom,
  aiArchiveFilterAtom,
  aiArchiveSearchQueryAtom,
  aiArchiveSortAtom,
  clearAIArchiveAtom,
  deleteAIArchiveEntryAtom,
  filteredAndSortedEntriesAtom,
  selectedAIEntryAtom,
  selectedAIEntryIdAtom,
  updateAIArchiveEntryAtom,
  updateAIEntryTagsAtom,
} from './aiArchive';

export type { ModalState } from './app';
export {
  activeViewAtom,
  currentModalTypeAtom,
  getInitialActiveView,
  isModalOpenAtom,
  isValidView,
  modalAtom,
  profileReturnViewAtom,
  selectedProfileAtom,
  selectItemAtom,
} from './app';
export { disconnectMyArchiveAtom, myArchiveProfileAtom } from './archive';
export {
  addToQueueAtom,
  advanceOnTrackEndAtom,
  clearPlaylistAtom,
  currentTrackAtom,
  currentTrackIndexAtom,
  isPlayingAtom,
  nextTrackAtom,
  playItemAtom,
  playlistAtom,
  playTrackAtIndexAtom,
  prevTrackAtom,
  removeFromPlaylistAtom,
  togglePlayPauseAtom,
} from './audioPlayer';
export type { DownloadItem, DownloadStatus } from './downloads';
export {
  activeDownloadCountAtom,
  addDownloadAtom,
  clearCompletedDownloadsAtom,
  DOWNLOAD_QUEUE_MAX_ITEMS,
  downloadManagerOpenAtom,
  downloadQueueAtom,
  removeDownloadAtom,
  trimDownloadQueue,
  updateDownloadProgressAtom,
} from './downloads';
// These atoms have dependencies on other store files
export {
  addItemsToCollectionAtom,
  addLibraryItemAtom,
  addTagsToItemsAtom,
  addUploaderFavoriteAtom,
  allTagsAtom,
  clearLibraryAtom,
  createCollectionAtom,
  deleteCollectionAtom,
  libraryItemIdentifiersAtom,
  libraryItemsAtom,
  removeItemsFromCollectionAtom,
  removeLibraryItemAtom,
  removeLibraryItemsAtom,
  removeUploaderFavoriteAtom,
  updateCollectionNameAtom,
  updateLibraryItemNotesAtom,
  updateLibraryItemTagsAtom,
  uploaderFavoriteSetAtom,
  uploaderFavoritesAtom,
  userCollectionsAtom,
} from './favorites';
export { geminiApiKeyAtom, hasGeminiApiKeyAtom } from './geminiApiKey';
export {
  browserLanguageAtom,
  languageAtom,
  languagePreferenceAtom,
  loadableTranslationsAtom,
} from './i18n';
export { deferredPromptAtom, isAppInstalledAtom, waitingWorkerAtom } from './pwa';
export {
  addDocumentToWorksetAtom,
  clearScriptoriumAtom,
  createWorksetAtom,
  deleteWorksetAtom,
  removeDocumentFromWorksetAtom,
  selectedDocumentIdAtom,
  selectedWorksetIdAtom,
  updateDocumentNotesAtom,
  updateWorksetNameAtom,
  worksetsAtom,
} from './scriptorium';
export {
  addSearchHistoryAtom,
  clearSearchHistoryAtom,
  facetsAtom,
  profileSearchQueryAtom,
  searchHistoryAtom,
  searchNavigationPendingAtom,
  searchQueryAtom,
  uploaderHubSearchQueryAtom,
} from './search';
export {
  accentColorAtom,
  autoArchiveAIAtom,
  autoplayMediaAtom,
  autoRunEntityExtractionAtom,
  DEFAULT_GEMINI_MODEL,
  defaultAiTabAtom,
  defaultDetailTabAllAtom,
  defaultSettings,
  defaultSortAtom,
  defaultUploaderDetailTabAtom,
  disableAnimationsAtom,
  enableAiFeaturesAtom,
  fontSizeAtom,
  GEMINI_MODEL_PRESETS,
  geminiModelAtom,
  highContrastModeAtom,
  isValidGeminiModelId,
  layoutDensityAtom,
  normalizeGeminiModelId,
  openLinksInNewTabAtom,
  rememberFiltersAtom,
  rememberSortAtom,
  resetSettingsAtom,
  resolvedThemeAtom,
  resolveGeminiModel,
  resultsPerPageAtom,
  scrollbarColorAtom,
  setSettingAtom,
  settingsAtom,
  showExplorerHubAtom,
  summaryToneAtom,
  themeAtom,
  underlineLinksAtom,
} from './settings';
export type { SettingsFocusSection } from './settingsNavigation';
export { settingsFocusSectionAtom } from './settingsNavigation';
// Atoms with no dependencies are exported first.
export { toastAtom } from './toast';
