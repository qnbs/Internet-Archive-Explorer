# Graph Report - Internet-Archive-Explorer  (2026-12-31)

## Corpus Check
- 772 files · ~305,618 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: (none) 13, .toml 1, .example 1)

## Summary
- 4986 nodes · 15199 edges · 230 communities (215 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 211 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e5b72a44`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- react
- audioPlayer.ts
- LibraryItemList.tsx
- ContentCarousel.tsx
- store/index.ts
- AppearanceSettings.tsx
- aiArchive.ts
- useBooksSearch.ts
- Icon
- store/progress.ts
- useGameFinder.ts
- types_mediatype
- useLanguage
- store/app.ts
- sw.js
- App.tsx
- archiveService.ts
- lucide-react
- ref_node_fs
- ImageDetailModal.tsx
- useStartFinds.ts
- RecRoom.test.tsx
- readAloud.test.tsx
- persistStorage.ts
- AGENTS.md — Internet Archive Explorer
- serviceWorker.ts
- ItemDetailLayout.tsx
- package.json
- publicDomainDay.test.tsx
- steps
- gameKeys.ts
- aiService.ts
- shelves.test.tsx
- ChoiceField.tsx
- interests.ts
- signIn.ts
- AppHistory
- mediaUtils.ts
- UploaderHubView.tsx
- EmulatorModal.tsx
- trust.test.tsx
- scripts
- Development Guidelines
- suspicious
- Changelog
- ArchiveItemSummary
- .constructor
- archiveSchemas.ts
- useMediaSession.ts
- DownloadManager.tsx
- audioPlayer.spec.ts
- AIToolsTab.tsx
- dataService.ts
- useDetailPlayback.ts
- Modal
- playerSpeed.ts
- cacheService.ts
- useToast
- i18n.ts
- DailyInsight.tsx
- Profile
- useGeminiAuth.ts
- useUploaderStats.ts
- correctness
- itemLanguages.ts
- analyze
- connection.ts
- check-asset-provenance.mjs
- MotifShelf.tsx
- manifest.json
- backupSchemas.ts
- AudioPlayer.tsx
- 🟢 Low Priority (Nice-to-Have)
- jotai
- ArchiveMetadata
- pages-smoke.yml
- affected-tests.mjs
- compilerOptions
- prune-deployments.yml
- subtitles.ts
- Architecture
- MediaType
- BooksFilterBar.tsx
- foldLanguage
- sync-locales.mjs
- SourceGuide.tsx
- AIGenerationType
- textPlaces.ts
- check-lockfile-sbom.mjs
- uploaderAccount.test.tsx
- OpenRouterSettings.tsx
- favorites.ts
- SavedPage.tsx
- offline.spec.ts
- Included license and notice texts
- MotifShelf.tsx
- errors.ts
- mockArchive
- formatter
- ReadAloudBar.tsx
- types/settings.ts
- controls.tsx
- overrides
- generate-third-party-notices.mjs
- rules
- ReadableText.tsx
- PlaylistPanel.tsx
- updates
- ModalManager.tsx
- capture-pwa-screenshots.mjs
- catalog.ts
- geminiApiKeyStorage.ts
- Audit Report — Internet Archive Explorer
- RecRoomView.tsx
- biome.json
- README.md
- HelpQuestions.tsx
- Deployment Guide — Internet Archive Explorer
- @playwright/test
- useAudioElement.ts
- setup
- FilterPanel.tsx
- Contributing to Internet Archive Explorer
- build-fonts.py
- modalAtom
- vite.config.js
- createIdbMock
- difficultMaterial.ts
- gamePanel.test.tsx
- bug_report.yml
- uploaderPages.test.tsx
- MyArchiveView.test.tsx
- utils/games.ts
- imageUtils.ts
- textAreas.test.ts
- feature_request.yml
- useReadingVoice.ts
- generate-brand-assets.mjs
- generate-pwa-assets.mjs
- FilmOptions.tsx
- ToastProvider
- fetchWithRetry
- check-bundle-size.mjs
- session.ts
- LibraryCollectionView.tsx
- descriptionHtml.ts
- ItemFacts.tsx
- MagicOrganizeModal.tsx
- run
- itemFacts.ts
- dependencies
- code-graphs.mjs
- readAloud.test.tsx
- store/scriptorium.ts
- index.tsx
- WebArchiveView.tsx
- PlayerSession.tsx
- ErrorBoundary.tsx
- dialogs.spec.ts
- archiveFixtures.ts
- 🟢 Low Priority (Nice-to-Have)
- StorytellerView.test.tsx
- Design
- with
- Internet Archive Explorer
- AIArchiveView.tsx
- requestQueue.ts
- TagsOverview.tsx
- RichTextEditor.tsx
- GeminiModelSelector
- jobs
- env
- useCommands.tsx
- tailwind.config.js
- Header.tsx
- serviceWorkerRegister.test.ts
- createIndexedDBCache
- vercel.json
- Release Process
- changelog
- sbom-lockfile
- follow
- FilmScreen.tsx
- Third-Party Notices
- HomeWall.tsx
- [1.4.0] - 2026-12-26
- Code graphs
- contact_links
- ci-gate
- ref_node_url
- openrouter.ts
- GeminiKeyPrompt.tsx
- assist
- [1.3.1] - 2026-10-02
- [Unreleased]
- resetAppOfflineCache
- PULL_REQUEST_TEMPLATE.md
- cross-browser-smoke
- e2e-a11y
- lighthouse
- security
- static-analysis
- ToastContext.tsx
- useSubtitles.ts
- [1.1.0] - 2026-07-12
- speak
- [1.3.14] - 2026-10-03
- ReaderPanes.tsx
- archiveService.test.ts
- storyFinds.ts
- pnpm
- vite-env.d.ts
- postCreate.sh
- SBOM.md
- check-asset-provenance.d.mts
- check-lockfile-sbom.d.mts
- Not Obvious From the Code
- useInsight
- ArchiveServiceError
- CacheManager.test.tsx
- VisibleObserver
- [1.3.16] - 2026-10-03
- [1.3.7] - 2026-10-02

## God Nodes (most connected - your core abstractions)
1. `useLanguage()` - 539 edges
2. `react` - 292 edges
3. `jotai` - 226 edges
4. `vitest` - 163 edges
5. `ArchiveItemSummary` - 141 edges
6. `MediaType` - 94 edges
7. `@testing-library/react` - 84 edges
8. `Icon()` - 81 edges
9. `lucide-react` - 71 edges
10. `SECONDARY_ACTION` - 60 edges

## Surprising Connections (you probably didn't know these)
- `H1: Fetching resilience — partially addressed` --references--> `useArchivalItems()`  [INFERRED]
  AUDIT.md → hooks/useArchivalItems.ts
- `Changed` --references--> `useArchivalItems()`  [INFERRED]
  CHANGELOG.md → hooks/useArchivalItems.ts
- `Changed` --references--> `useArchivalItems()`  [INFERRED]
  CHANGELOG.md → hooks/useArchivalItems.ts
- `Added` --references--> `useExplorerSearch()`  [INFERRED]
  CHANGELOG.md → hooks/useExplorerSearch.ts
- `Added` --references--> `useItemDetail()`  [INFERRED]
  CHANGELOG.md → hooks/useItemDetail.ts

## Import Cycles
- 2-file cycle: `store/persistStorage.ts -> store/safeStorage.ts -> store/persistStorage.ts`

## Communities (230 total, 15 thin omitted)

### Community 0 - "react"
Cohesion: 0.08
Nodes (47): HandoffFormProps, PlannedHandoff, ErrorBoundaryFallbackProps, Cartridge(), PLASTICS, ALWAYS_OPEN_ON_ARCHIVE, GameCard, useStartGame() (+39 more)

### Community 1 - "audioPlayer.ts"
Cohesion: 0.07
Nodes (43): GoOn(), ShelfFailed(), StartedShelf, StartedShelfPlace(), HowFar(), StartedFind(), useGoOn(), goOn() (+35 more)

### Community 2 - "LibraryItemList.tsx"
Cohesion: 0.10
Nodes (35): LibraryDetailContentProps, LibraryItemCardProps, KeepSearch(), LibraryItemList(), LibraryItemListProps, LibraryLanguageFilter(), Rows(), RowsProps (+27 more)

### Community 3 - "ContentCarousel.tsx"
Cohesion: 0.08
Nodes (38): SourceItemCard(), ContentCarouselProps, LOADING_KINDS, CheckBox(), Description(), LibraryItemCard, Body(), FoundItems() (+30 more)

### Community 4 - "store/index.ts"
Cohesion: 0.07
Nodes (50): CustomModelField(), handleApply(), CustomModelFieldProps, GeminiModelSelectorProps, PRESET_IDS, accentColorAtom, adoptNewDefaultColors(), autoplayMediaAtom (+42 more)

### Community 5 - "AppearanceSettings.tsx"
Cohesion: 0.15
Nodes (24): ApiKeyInput(), GoogleLoginButton(), SORT_OPTIONS, AccessibilitySettings(), AiSettings(), GeminiSettings(), PROVIDERS, ProviderSetting() (+16 more)

### Community 6 - "aiArchive.ts"
Cohesion: 0.08
Nodes (34): AIArchiveDetailContent(), AIArchiveDetailContentProps, AIArchiveDetailPane(), Content(), Sources(), AIArchiveItemCard, AIArchiveItemCardProps, SORTS (+26 more)

### Community 7 - "useBooksSearch.ts"
Cohesion: 0.24
Nodes (14): dedupeItems(), getNextBooksPage(), getTotalResults(), useBooksQueryParams(), useBooksSearch(), BOOK_COLLECTION_CLAUSE, buildBooksDiscoveryQuery(), buildBooksDiscoverySort() (+6 more)

### Community 8 - "Icon"
Cohesion: 0.08
Nodes (34): HelpNav(), HelpNavProps, HelpQuestions(), Icon(), SettingsNav(), SettingsNavProps, SettingsResults(), SettingsResultsProps (+26 more)

### Community 9 - "store/progress.ts"
Cohesion: 0.12
Nodes (32): MEDIA_EVENTS, Tracker, useMediaProgress(), toStartedFinds(), forgottenIdsAtom, hasProgressAtom, isUnsavedAtom, progressAtom (+24 more)

### Community 10 - "useGameFinder.ts"
Cohesion: 0.16
Nodes (17): AiFailure(), AiTask(), AiTaskProps, AiWorking(), AskText(), ask(), show(), AILoadingIndicator() (+9 more)

### Community 11 - "types_mediatype"
Cohesion: 0.12
Nodes (22): ResultsGrid(), HoldingsProps, ProfileHoldings(), ProfileList(), UploaderCollections(), UploaderFavorites(), UploaderPostsTab(), UploaderWebArchiveTab() (+14 more)

### Community 12 - "useLanguage"
Cohesion: 0.09
Nodes (39): ForYouView, InsightRequest(), ContentCarousel(), renderRow(), LoadError(), Contributors(), MoreUploads(), SelectedSource() (+31 more)

### Community 13 - "store/app.ts"
Cohesion: 0.06
Nodes (48): ActiveFilter, ActiveFilters(), listFilters(), passFocusOn(), yearLabel(), ARCHIVE_TARGET, OWN_TARGETS, PROFILE_TARGET (+40 more)

### Community 14 - "sw.js"
Cohesion: 0.08
Nodes (51): answerFor(), API_HOSTNAMES, APP_FILES, appFileCaches(), askTabs(), cleanUpSometimes(), evictLRUFromCache(), filesWithHash() (+43 more)

### Community 15 - "App.tsx"
Cohesion: 0.10
Nodes (32): App(), AppContent(), renderView(), BooksView, ExplorerView, HelpView, ImagesHubView, LibraryView (+24 more)

### Community 16 - "archiveService.ts"
Cohesion: 0.10
Nodes (32): useAccount(), ItemDetailTab, resolveInitialTab(), useActiveTab(), useItemDetail(), useMetadataRefresh(), usePlainText(), useScriptoriumTextSearch() (+24 more)

### Community 17 - "lucide-react"
Cohesion: 0.09
Nodes (33): AddDocumentModal(), DocumentListItem(), DocumentListItemProps, DocumentReader(), renderText(), DocumentReaderProps, RestrictedDocumentNotice(), ScriptoriumHub() (+25 more)

### Community 18 - "ref_node_fs"
Cohesion: 0.08
Nodes (15): PATTERN, subject, TYPES, [name, outDir], env, SCRIPT, TESTS, key() (+7 more)

### Community 19 - "ImageDetailModal.tsx"
Cohesion: 0.12
Nodes (32): Answer, InsightRequestProps, InsightSource, AnalysisPanel(), AnalysisPanelProps, Conversation, ImageAnalysis(), handleAnalyze() (+24 more)

### Community 20 - "useStartFinds.ts"
Cohesion: 0.12
Nodes (19): askEach(), loadAdded(), loadPopular(), loadStored(), PopularFinds, hubTrendingCache, createMockIdb(), sampleItem (+11 more)

### Community 21 - "RecRoom.test.tsx"
Cohesion: 0.16
Nodes (12): gameFiltersAtom, hasGameFiltersAtom, NO_GAME_FILTERS, randomGameAtom, recentGamesAtom, rememberGameAtom, defender, doom (+4 more)

### Community 22 - "readAloud.test.tsx"
Cohesion: 0.13
Nodes (20): Place, ReadAloudOptions, useClaim(), usePlace(), goTo(), useReadAloud(), useReader(), useSentences() (+12 more)

### Community 23 - "persistStorage.ts"
Cohesion: 0.15
Nodes (24): [1.3.2] - 2026-10-02, Added, Changed, beginIndexedDbWrite(), clearIndexedDbPersistStore(), commitIndexedDbPersistKey(), hydratePersistStorage(), IDB_KEY_SET (+16 more)

### Community 24 - "AGENTS.md — Internet Archive Explorer"
Cohesion: 0.04
Nodes (44): 0. Current Work (order set by the owner, 29 December 2026), 10. Known Tech Debt (do not enlarge), 11. Hello-World Smoke, 12. External APIs, 1. Project Overview, 2. Technology Stack, 3. Project Structure, 4. Build, Dev, and Test Commands (+36 more)

### Community 25 - "serviceWorker.ts"
Cohesion: 0.07
Nodes (23): AS_COVER, expectUntouched(), ScriptElement, serviceWorkerRegistrationScript, CONTENT, german, HTML, names() (+15 more)

### Community 26 - "ItemDetailLayout.tsx"
Cohesion: 0.08
Nodes (44): PlayerTimeline(), FilmParts(), PartFacts(), PartRow(), Emulate, isUnplayableGame(), ItemActions(), MainAction() (+36 more)

### Community 27 - "package.json"
Cohesion: 0.06
Nodes (43): devDependencies, autoprefixer@^10.6.1, @axe-core/playwright@^4.13.0, @biomejs/biome@^2.5.15, gh-pages@^6.3.0, jsdom@^26.1.0, @playwright/test@^1.63.0, postcss@^8.5.23 (+35 more)

### Community 28 - "publicDomainDay.test.tsx"
Cohesion: 0.36
Nodes (6): LoadedDay(), loadShelf(), PublicDomainDay(), loadAreaTexts(), show(), placeOfPublicDomainDay()

### Community 29 - "steps"
Cohesion: 0.05
Nodes (42): cancel-in-progress, group, queue, concurrency, environment, if, permissions, runs-on (+34 more)

### Community 30 - "gameKeys.ts"
Cohesion: 0.12
Nodes (17): BUTTONS, CONSOLE_KEYS, GAME_BOY, GameAction, HAS_MORE_BUTTONS, INTELLIVISION, KeyCard, KeyRow (+9 more)

### Community 31 - "aiService.ts"
Cohesion: 0.08
Nodes (35): write(), generateJson(), generateText(), analyzeImage(), answerFromText(), askAboutImage(), extractEntities(), findLibraryConnections (+27 more)

### Community 32 - "shelves.test.tsx"
Cohesion: 0.12
Nodes (34): AIInsightPanel(), AudioFind(), AiCorner(), AiCornerProps, DailyFind(), DailyFindProps, SHAPES, FeatureSlot() (+26 more)

### Community 33 - "ChoiceField.tsx"
Cohesion: 0.17
Nodes (19): ChoiceDialog(), move(), ChoiceField(), ChoiceOptionLeading(), ChoiceOptionRow(), ChoiceOptionText(), ChoiceSearchBar(), ChoiceTriggerLabel() (+11 more)

### Community 34 - "interests.ts"
Cohesion: 0.08
Nodes (35): InterestPickerProps, LoadedSuggestions(), showAll(), SuggestionShelf(), SuggestionShelfProps, useTexts(), NO_TOPICS, useInterests() (+27 more)

### Community 35 - "signIn.ts"
Cohesion: 0.09
Nodes (35): SignInAction(), connectionAtom, absent, appMarker, Attempt, attemptSchema, base64Url(), CALLBACK_FIELDS (+27 more)

### Community 36 - "AppHistory"
Cohesion: 0.06
Nodes (50): ModalState, AppHistory, leave(), OpenDialog, openViewDialogs(), Store, viewDialogs, Availability (+42 more)

### Community 37 - "mediaUtils.ts"
Cohesion: 0.07
Nodes (52): ItemDetailFilesTabProps, findMedia(), mediaOf(), NO_FILMS, PlayableMedia, soundingIdAtom, useAutoplay(), useDetailPlayback() (+44 more)

### Community 38 - "UploaderHubView.tsx"
Cohesion: 0.08
Nodes (35): STEPS, Tab, TabButton(), TabButtonProps, TabPanel(), Tabs(), TabsProps, ProfileSection() (+27 more)

### Community 39 - "EmulatorModal.tsx"
Cohesion: 0.19
Nodes (20): BeforeStart(), EmulatorModal(), EmulatorModalProps, enterFullscreen(), LeaveFullscreen(), Machine(), useGameWindow(), handleFullscreen() (+12 more)

### Community 40 - "trust.test.tsx"
Cohesion: 0.06
Nodes (48): FIELDS, NO_FINDS, useFinds(), useSimilarFinds(), GOOD, isArchiveUp, RELEASE, RESTRICTED (+40 more)

### Community 41 - "scripts"
Cohesion: 0.05
Nodes (37): scripts, audit, audit:fix, build, build:analyze, capture:pwa-screenshots, check, check:asset-provenance (+29 more)

### Community 42 - "Development Guidelines"
Cohesion: 0.11
Nodes (17): Adding a New Feature, Architecture Overview, Core Stack, Current Tech Stack (installed — do NOT re-add), Development Guidelines, Directory Structure, Goal, i18n System (+9 more)

### Community 43 - "suspicious"
Cohesion: 0.06
Nodes (36): suspicious, noAsyncPromiseExecutor, noCatchAssign, noClassAssign, noCommentText, noCompareNegZero, noControlCharactersInRegex, noDebugger (+28 more)

### Community 44 - "Changelog"
Cohesion: 0.06
Nodes (35): [1.0.0] - 2026-04-14, [1.3.0] - 2026-07-12, [1.3.10] - 2026-10-03, [1.3.11] - 2026-10-03, [1.3.12] - 2026-10-03, [1.3.13] - 2026-10-03, [1.3.18] - 2026-10-03, [1.3.19] - 2026-10-03 (+27 more)

### Community 45 - "ArchiveItemSummary"
Cohesion: 0.05
Nodes (60): BookPages(), BookReaderModal(), BookReaderModalProps, BookText(), renderText(), hintFor(), Layer(), PicturesSwitch() (+52 more)

### Community 46 - ".constructor"
Cohesion: 0.11
Nodes (28): zod, pause(), send(), validateReply(), waitForTurn(), CLOSING, findEnd(), findJsonValues() (+20 more)

### Community 47 - "archiveSchemas.ts"
Cohesion: 0.09
Nodes (28): accountUploadsSchema, archiveFileSchema, archiveItemSummarySchema, archiveMetadataSchema, archiveSearchResponseSchema, closestSnapshotSchema, extractedEntitiesSchema, gameRecommendationsSchema (+20 more)

### Community 48 - "useMediaSession.ts"
Cohesion: 0.11
Nodes (21): ACTIONS, addCover(), follow(), show(), update(), goTo(), isSupported(), NowPlaying (+13 more)

### Community 49 - "DownloadManager.tsx"
Cohesion: 0.13
Nodes (25): M9: Download manager queue unbounded — addressed, BlockedNotice(), DirectLink(), DownloadList(), DownloadManager(), isSettled(), activeDownloadCountAtom, addDownloadAtom (+17 more)

### Community 50 - "audioPlayer.spec.ts"
Cohesion: 0.12
Nodes (19): MEDIA, mediaSummary(), mockAudioAlbumRoutes(), mockMedia(), SILENT_WAV, LENDING_MULTI_OL, LENDING_SINGLE_OL, mockBookRoutes() (+11 more)

### Community 51 - "AIToolsTab.tsx"
Cohesion: 0.28
Nodes (10): FoundNames(), FoundNamesProps, GROUPS, Summary(), AIToolsTab(), AIToolsTabProps, askedByItself, useAutomaticStart() (+2 more)

### Community 52 - "dataService.ts"
Cohesion: 0.10
Nodes (33): commitBackup(), EXPORTABLE_LANGUAGES, exportAllData(), importData(), libraryArrayToRecord(), MANAGED_STORAGE_KEYS, readList(), readPreferences() (+25 more)

### Community 53 - "useDetailPlayback.ts"
Cohesion: 0.15
Nodes (14): useFilm(), useFirstPart(), usePart(), useScreen(), useSeenUrls(), goTo(), Place, placeOf() (+6 more)

### Community 54 - "Modal"
Cohesion: 0.11
Nodes (23): [1.3.17] - 2026-10-03, Added, PlaylistPanel(), Modal(), modalLayout(), ModalProps, ModalSize, ModalTone (+15 more)

### Community 55 - "playerSpeed.ts"
Cohesion: 0.23
Nodes (10): isSpokenWord(), known(), passingSpeedAtom, Speed, speedAtom, SPEEDS, SPOKEN_WORD, storedSpeedAtom (+2 more)

### Community 56 - "cacheService.ts"
Cohesion: 0.10
Nodes (32): useContributionSample(), jotaiStore, useExplorerSearch(), ArchivePage, buildArchivePage(), refreshCachedPage(), useInfiniteArchive(), UseInfiniteArchiveOptions (+24 more)

### Community 57 - "useToast"
Cohesion: 0.12
Nodes (27): ShareButton(), AddTagsModal(), NewCollectionModal(), BackupSettings(), askToRestore(), restore(), save(), BackupSettingsProps (+19 more)

### Community 58 - "i18n.ts"
Cohesion: 0.12
Nodes (21): AreaNamespace, areaTextsAtom, browserLanguageAtom, detectBrowserLanguage(), fetchTexts(), fetchTextsOrEnglish(), findMissing(), isRecord() (+13 more)

### Community 59 - "DailyInsight.tsx"
Cohesion: 0.24
Nodes (10): DailyInsight(), ask(), renderContent(), InsightText(), findArchivedDailyInsight(), generateDailyHistoricalEvent, aiArchiveAtom, finds (+2 more)

### Community 60 - "Profile"
Cohesion: 0.11
Nodes (32): ConnectAccountProps, FollowButton(), MediaShareProps, ProfileCard(), ProfileCardProps, ProfileLink(), addressOf(), Figure (+24 more)

### Community 61 - "useGeminiAuth.ts"
Cohesion: 0.18
Nodes (19): base64UrlEncode(), createCodeChallenge(), createCodeVerifier(), TokenResponse, useGeminiAuth(), invalidateAiSession(), forgetRejectedToken(), clearStoredOAuthToken() (+11 more)

### Community 62 - "useUploaderStats.ts"
Cohesion: 0.11
Nodes (39): ProfileAbout(), buildUploaderStatTasks(), countAccount(), countOrZero(), STAT_MEDIA_TYPES, useUploaderStats(), ACCOUNT_NO_FAVORITES, ACCOUNT_WITH_FAVORITES (+31 more)

### Community 63 - "correctness"
Cohesion: 0.07
Nodes (28): noChildrenProp, noConstantCondition, noConstAssign, noEmptyCharacterClassInRegex, noEmptyPattern, noGlobalObjectCalls, noInnerDeclarations, noInvalidConstructorSuper (+20 more)

### Community 64 - "itemLanguages.ts"
Cohesion: 0.13
Nodes (26): keep(), accountFilters(), included(), autonyms, catalog(), cleanLanguageToken(), DisplayLocale, displayNamesCache (+18 more)

### Community 65 - "analyze"
Cohesion: 0.07
Nodes (27): name, runs-on, steps, strategy, timeout-minutes, jobs, analyze, language (+19 more)

### Community 66 - "connection.ts"
Cohesion: 0.19
Nodes (17): requestJson(), authorization(), checkWorker(), connect(), connectFromOpenRouterReturn(), establishConnection(), limits, normalizeKey() (+9 more)

### Community 67 - "check-asset-provenance.mjs"
Cohesion: 0.15
Nodes (26): getFingerprintResults(), getJsonPointerValue(), getManifestAssetReferences(), hashSha256(), isAbsoluteHttpsUrl(), isMediaFile(), listFiles(), main() (+18 more)

### Community 68 - "MotifShelf.tsx"
Cohesion: 0.12
Nodes (18): DailyTrail(), noteKey(), titleKey(), useIsNear(), WhenNear(), useSearchAndGo(), loadTrail(), useTrail() (+10 more)

### Community 69 - "manifest.json"
Cohesion: 0.07
Nodes (26): background_color, categories, description, dir, display, display_override, icons, id (+18 more)

### Community 70 - "backupSchemas.ts"
Cohesion: 0.09
Nodes (27): archiveItemSummarySchema, BACKUP_VERSION_V1, backupLanguageSchema, backupSchemaV1, backupSchemaV2, exportPreferences(), forbiddenKey(), getBackupJsonByteLength() (+19 more)

### Community 71 - "AudioPlayer.tsx"
Cohesion: 0.11
Nodes (18): AudioPlayer(), openerOf(), OpenerProps, OptionsButton(), PanelName, PanelProps, PANELS, PlayerSession (+10 more)

### Community 72 - "🟢 Low Priority (Nice-to-Have)"
Cohesion: 0.13
Nodes (15): 🔴 Critical — None Found, H1: Fetching resilience — partially addressed, H2: Unit test coverage — partially addressed, H3: WCAG 2.2 AA gap — addressed, H4: API response validation — addressed, H5: `forceConsistentCasingInFileNames` — addressed (`tsconfig.json`), 🟠 High Priority (Next Sprint), M10: `noUnusedLocals` / `noUnusedParameters` — enabled in `tsconfig.json` (+7 more)

### Community 73 - "jotai"
Cohesion: 0.06
Nodes (27): Backlog — i18n & Toast, July 12 2026 Deep Audit & Phase 0 Fixes (v1.4.0 prep), AddToCollectionModal(), OfflineHubBanner(), offlineMessageKey(), ResultsHeader(), CacheAgeIndicator(), CacheAgeIndicatorProps (+19 more)

### Community 74 - "ArchiveMetadata"
Cohesion: 0.17
Nodes (11): clampZoom(), distance(), INITIAL_VIEW, midpoint(), PAN, useImageViewer(), zoomAround(), PointerEventStub (+3 more)

### Community 75 - "pages-smoke.yml"
Cohesion: 0.08
Nodes (25): concurrency, cancel-in-progress, group, EXPECTED_DEPLOYMENT_RUN_ID, EXPECTED_DEPLOYMENT_SHA, GH_TOKEN, jobs, smoke (+17 more)

### Community 76 - "affected-tests.mjs"
Cohesion: 0.11
Nodes (19): base, changed, files(), git(), importers, isCode(), isCovered(), others (+11 more)

### Community 77 - "compilerOptions"
Cohesion: 0.08
Nodes (25): compilerOptions, allowImportingTsExtensions, baseUrl, forceConsistentCasingInFileNames, ignoreDeprecations, incremental, isolatedModules, jsx (+17 more)

### Community 78 - "prune-deployments.yml"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, queue, GH_TOKEN, KEEP_DEPLOYMENTS, keep, jobs (+16 more)

### Community 79 - "subtitles.ts"
Cohesion: 0.30
Nodes (11): languageCode(), describe(), findPart(), findSubtitles(), isAboutText(), isBefore(), languageAtEnd(), languageIn() (+3 more)

### Community 80 - "Architecture"
Cohesion: 0.11
Nodes (17): Architecture, Clarify before implementing architectural decisions, Data Fetching Resilience, i18n System, Internet Archive Explorer — Notes for AI Assistants & Cursor, Key Conventions, Known Tech Debt (don't add more), Match existing patterns exactly (+9 more)

### Community 81 - "MediaType"
Cohesion: 0.07
Nodes (37): BookLendingPanel(), BookLendingPanelProps, AccountUploadsRequest, state, baseBook, baseMetadata, baseBook, baseMetadata (+29 more)

### Community 82 - "BooksFilterBar.tsx"
Cohesion: 0.23
Nodes (12): BooksLendingLinks(), BooksFilterBar(), BooksFilterBarProps, BooksSecondaryFilters(), countSecondaryFilters(), isValidBookYear(), LendingCatalogToggle(), MobileFilterToggle() (+4 more)

### Community 83 - "foldLanguage"
Cohesion: 0.57
Nodes (5): canAppendCustom(), classifyChoice(), MatchBucket, matchChoices(), foldLanguage()

### Community 84 - "sync-locales.mjs"
Cohesion: 0.14
Nodes (21): assertNoSymlinkPath(), assertNoSymlinkTree(), assertOpenedFileMatchesPath(), isFileExistsError(), isMissingFileError(), isPlainObject(), PROTOTYPE_KEYS, readFileNoFollow() (+13 more)

### Community 85 - "SourceGuide.tsx"
Cohesion: 0.12
Nodes (21): SECTION_ICONS, SourceGuide(), SourceGuideProps, SourceRow(), SourceRowProps, ICON_PATHS, IconName, isSame() (+13 more)

### Community 86 - "AIGenerationType"
Cohesion: 0.09
Nodes (21): ImageDetailModal(), AnalysisQuery, generationFn, items, store, user, answer, state (+13 more)

### Community 87 - "textPlaces.ts"
Cohesion: 0.18
Nodes (17): useReadingMark(), SpokenTextOptions, scrolledFor(), caretAt(), coveringBars(), Frame, frameOf(), keepInSight() (+9 more)

### Community 88 - "check-lockfile-sbom.mjs"
Cohesion: 0.20
Nodes (17): assertCondition(), getDescribedPackageIds(), getNpmPurls(), isMatchingNpmPurl(), isRecord(), main(), registerSpdxId(), sha256() (+9 more)

### Community 89 - "uploaderAccount.test.tsx"
Cohesion: 0.11
Nodes (16): ReviewCard(), ReviewCardProps, UploaderReviewsTab(), Waiting(), useGrowingList(), useInfiniteScroll(), UseInfiniteScrollOptions, PagedListOptions (+8 more)

### Community 90 - "OpenRouterSettings.tsx"
Cohesion: 0.12
Nodes (25): ask(), Catalog(), CatalogStatus(), Filter(), ForgetKey(), KeyField(), KeyForm(), matches() (+17 more)

### Community 91 - "favorites.ts"
Cohesion: 0.08
Nodes (36): ShelfToolsProps, FollowButtonProps, addLibraryItemAtom, addTagsToItemsAtom, addUploaderFavoriteAtom, BestResultUpdate, changeTags(), clearLibraryAtom (+28 more)

### Community 92 - "SavedPage.tsx"
Cohesion: 0.21
Nodes (17): DateShelf(), DateShelfProps, Copy(), CopyProps, SavedPage(), SavedPageProps, useSnapshot(), getClosestSnapshot() (+9 more)

### Community 93 - "offline.spec.ts"
Cohesion: 0.10
Nodes (9): { firstVisitKB }, AREAS, seededStorage, BASE_PATH, buildRelease(), Connection, Host, startHost() (+1 more)

### Community 94 - "Included license and notice texts"
Cohesion: 0.09
Nodes (22): `aria-hidden@1.2.6`, `react-remove-scroll@2.7.2`, `react-style-singleton@2.2.3`, `use-callback-ref@1.3.3`, `use-sidecar@1.1.3`, `@babel/code-frame@7.29.0`, `@babel/helper-string-parser@7.29.7`, `@babel/helper-validator-identifier@7.29.7`, `@babel/template@7.28.6`, `@babel/types@7.29.7`, `@babel/parser@7.29.7`, `cmdk@1.1.1`, `csstype@3.2.3`, `detect-node-es@1.1.0`, `dompurify@3.5.1`, `dompurify@3.5.1` (+14 more)

### Community 95 - "MotifShelf.tsx"
Cohesion: 0.14
Nodes (16): CompareImages(), ImageCredit(), Rights(), RightsLink(), motifOptions(), MotifShelf(), Motif, RightsNote (+8 more)

### Community 96 - "errors.ts"
Cohesion: 0.15
Nodes (14): AiError, AiErrorCode, codeFor(), CODES, fetchAnswer(), HttpAnswer, messageOf(), parseBody() (+6 more)

### Community 97 - "mockArchive"
Cohesion: 0.13
Nodes (8): boxOf(), open(), overlap(), track, VIEWPORTS, registration(), mockArchive(), seedStorage()

### Community 98 - "formatter"
Cohesion: 0.11
Nodes (20): formatter, arrowParentheses, attributePosition, bracketSameLine, bracketSpacing, enabled, expand, formatWithErrors (+12 more)

### Community 99 - "ReadAloudBar.tsx"
Cohesion: 0.14
Nodes (18): Controls(), PlayButtons(), ReadAloudBar(), ReadAloudButton(), ReadAloudOptions(), Reading, Spoken, SpokenProps (+10 more)

### Community 100 - "types/settings.ts"
Cohesion: 0.29
Nodes (7): LanguageHook, BookSourceStatus, CategoryContent, SearchSort, AppSettings, LanguagePreference, UploaderTab

### Community 101 - "controls.tsx"
Cohesion: 0.16
Nodes (15): MINUTES, PlayerOptions(), SleepChoice(), SpeedChoice(), KeysWith, PickSettingProps, StoredId, SwitchSettingProps (+7 more)

### Community 102 - "overrides"
Cohesion: 0.10
Nodes (19): overrides, @babel/core, brace-expansion, browserslist, cross-spawn, dompurify, esbuild, glob (+11 more)

### Community 103 - "generate-third-party-notices.mjs"
Cohesion: 0.11
Nodes (16): bundledFonts, checkOnly, collectPackages(), compareText(), inventoryOutput, inventoryRows, licenseBlocks, licenseGroups (+8 more)

### Community 104 - "rules"
Cohesion: 0.11
Nodes (19): noAdjacentSpacesInRegex, noExtraBooleanCast, noUselessCatch, noUselessEscapeInRegex, noUselessTypeConstraint, linter, enabled, includes (+11 more)

### Community 105 - "ReadableText.tsx"
Cohesion: 0.31
Nodes (5): DocumentSearchBar(), DocumentSearchBarProps, buildHighlightSegments(), findLiteralMatchStarts(), TextHighlightSegment

### Community 106 - "PlaylistPanel.tsx"
Cohesion: 0.22
Nodes (13): PlaylistItemRow(), PlaylistPanelProps, PlaylistRowProps, formatTrackCreator(), formatTrackSubtitle(), TrackArtwork(), TrackArtworkProps, UseAudioElementOptions (+5 more)

### Community 107 - "updates"
Cohesion: 0.11
Nodes (18): dependency-type, prefix, dependency-name, update-types, day, interval, time, updates (+10 more)

### Community 108 - "ModalManager.tsx"
Cohesion: 0.08
Nodes (36): AIArchiveView, AudiothekView, MyArchiveView, RecRoomView, VideothekView, July 2026 Deep Audit — BYOK, CI & Resilience, [1.2.0] - 2026-07-12, Added (+28 more)

### Community 109 - "capture-pwa-screenshots.mjs"
Cohesion: 0.14
Nodes (15): basePath, CAPTURES, createScreenshotSearchResponse(), createSyntheticThumbnail(), __dirname, fulfillScreenshotArchiveRequest(), main(), MEDIA_COLORS (+7 more)

### Community 110 - "catalog.ts"
Cohesion: 0.18
Nodes (15): entry, identity, Model, parseCatalog(), response, uniqueRows(), usable(), classify() (+7 more)

### Community 111 - "geminiApiKeyStorage.ts"
Cohesion: 0.22
Nodes (15): authHeaders(), clearGeminiApiKey(), GEMINI_API_KEY_STORAGE_KEY, getBuildTimeGeminiKeyFallback(), getGeminiApiKey(), getLocalStorage(), getSessionStorage(), hasGeminiApiKey() (+7 more)

### Community 112 - "Audit Report — Internet Archive Explorer"
Cohesion: 0.12
Nodes (16): Architecture Assessment, Architecture Risks, Audit Report — Internet Archive Explorer, Executive Summary, File Reference, Final Housekeeping June 2026 — Main stable, Housekeeping Sprint June 2026 — Deployment & Toolchain, Issues Fixed in This Audit (+8 more)

### Community 113 - "RecRoomView.tsx"
Cohesion: 0.24
Nodes (15): GameFilterBar(), GameFinder(), GameRow(), GameRowProps, GameShelf(), LoadedShelf(), LoadingGames(), remove() (+7 more)

### Community 114 - "biome.json"
Cohesion: 0.12
Nodes (16): css, parser, files, includes, indentScriptAndStyle, selfCloseVoidElements, html, formatter (+8 more)

### Community 115 - "README.md"
Cohesion: 0.12
Nodes (11): Deployment coupling, Optional (for solo workflow), Recommended Branch Protection Rules for `main`, Related, Required Settings, Why These Rules, Reporting a Vulnerability, Scope (+3 more)

### Community 116 - "HelpQuestions.tsx"
Cohesion: 0.11
Nodes (30): HelpAnswer(), isEntry(), Marked(), MarkedProps, toBlocks(), AreaButton(), AreaButtonProps, HelpQuestionsProps (+22 more)

### Community 117 - "Deployment Guide — Internet Archive Explorer"
Cohesion: 0.12
Nodes (17): Alternative hosting, Build environment (Actions), CI green but Pages smoke fails, CI pipeline, Deployment Guide — Internet Archive Explorer, Deployment pruning, Environment Variables, GitHub Pages (primary) (+9 more)

### Community 118 - "@playwright/test"
Cohesion: 0.14
Nodes (9): normalizedBasePath, @playwright/test, PAGES, WCAG_AA_TAGS, docs, labels, openSettings(), waitForAppShell() (+1 more)

### Community 119 - "useAudioElement.ts"
Cohesion: 0.23
Nodes (15): attachAudioListeners(), handleDurationChange(), handleEnded(), handleError(), handlePause(), handlePlay(), handleTimeUpdate(), isAbortError() (+7 more)

### Community 121 - "FilterPanel.tsx"
Cohesion: 0.25
Nodes (7): AVAILABILITY_OPTIONS, KIND_OPTIONS, AvailabilityFieldset(), FilterPanel(), optionClass(), toggled(), KIND_ICONS

### Community 122 - "Contributing to Internet Archive Explorer"
Cohesion: 0.12
Nodes (16): Before every commit (full gate), Branch Protection, Bundle Size, Commands, Commit Format, Contributing to Internet Archive Explorer, Cursor Pro+ Setup, If ESLint still appears noisy (+8 more)

### Community 123 - "build-fonts.py"
Cohesion: 0.16
Nodes (5): advance_change(), fontsource(), narrowed(), open_zero(), rename()

### Community 124 - "modalAtom"
Cohesion: 0.12
Nodes (20): InstallBanner(), later(), start(), BrowserSteps(), InstallModal(), NoticeArea(), Notice(), NoticeProps (+12 more)

### Community 125 - "vite.config.js"
Cohesion: 0.15
Nodes (6): offlineFiles(), folders, release(), CHUNKS, __dirname, __filename

### Community 126 - "createIdbMock"
Cohesion: 0.12
Nodes (4): createIdbMock(), MockRequestOptions, MockTransactionController, StoreRecord

### Community 127 - "difficultMaterial.ts"
Cohesion: 0.17
Nodes (13): ContextNote(), JAPANESE_RELOCATION, difficultiesOf(), Difficulty, INTERNED, Known, names(), NOTHING_DIFFICULT (+5 more)

### Community 128 - "gamePanel.test.tsx"
Cohesion: 0.18
Nodes (10): BestResult(), GamePanel(), Key(), KeyCard(), defender, doom, store, keyCardOf() (+2 more)

### Community 129 - "bug_report.yml"
Cohesion: 0.13
Nodes (14): description, label, placeholder, value, body, attributes, id, type (+6 more)

### Community 130 - "uploaderPages.test.tsx"
Cohesion: 0.15
Nodes (10): UploaderFavoritesTab(), useDebounce(), UploadsChoice, UploadsOrder, uploadsOrderAtom, ada, navigateToProfile, stats (+2 more)

### Community 131 - "MyArchiveView.test.tsx"
Cohesion: 0.11
Nodes (21): AccountForm(), search(), ConnectAccount(), search(), useAccountText(), useNameSearch(), MyArchiveView(), disconnectMyArchiveAtom (+13 more)

### Community 132 - "utils/games.ts"
Cohesion: 0.20
Nodes (13): useGames(), gameAt(), pickGame(), randomPosition(), useRandomGame(), buildGameQuery(), COLLECTIONS, COMPUTERS (+5 more)

### Community 133 - "imageUtils.ts"
Cohesion: 0.25
Nodes (9): arrayBufferToBase64(), bestImageUrl(), buildDirectImageCandidates(), extractArchiveDownloadIdentifier(), findBestImageUrl(), getItemImageUrl(), ImageCorsFetchError, PREFERRED_FORMATS (+1 more)

### Community 134 - "textAreas.test.ts"
Cohesion: 0.24
Nodes (14): always, check(), importsOf(), isArea(), lookAt(), missing, Part, partsOf() (+6 more)

### Community 135 - "feature_request.yml"
Cohesion: 0.14
Nodes (13): description, label, value, body, attributes, id, type, validations (+5 more)

### Community 136 - "useReadingVoice.ts"
Cohesion: 0.31
Nodes (12): read(), useLocalVoices(), isLanguage(), keyOf(), problemOf(), useReadingVoice(), languageTag(), localeOf() (+4 more)

### Community 137 - "generate-brand-assets.mjs"
Cohesion: 0.19
Nodes (10): circle(), docsDir, iconsDir, mark(), ON_DARK, ON_LIGHT, root, smallMark() (+2 more)

### Community 138 - "generate-pwa-assets.mjs"
Cohesion: 0.16
Nodes (12): basePath, chunk(), crc32(), __dirname, manifest, manifestOutputPath, manifestTemplatePath, png() (+4 more)

### Community 139 - "FilmOptions.tsx"
Cohesion: 0.20
Nodes (13): Field(), FieldProps, FilmOptions(), FilmOptionsProps, labelOfVersion(), SubtitleField(), Subtitles, Progress() (+5 more)

### Community 140 - "ToastProvider"
Cohesion: 0.14
Nodes (12): ToastProvider(), LibraryView(), show(), renderWithProviders(), screenSize, show(), store, show() (+4 more)

### Community 141 - "fetchWithRetry"
Cohesion: 0.25
Nodes (12): Unreleased, [1.0.1] - 2026-05-24, Added, Changed, applyJitter(), delay(), fetchWithRetry(), mayRetry() (+4 more)

### Community 142 - "check-bundle-size.mjs"
Cohesion: 0.15
Nodes (11): applicationAssets, budgetsPath, { chunks: budgets, totalKB: totalBudget }, COL, __dirname, excludedLegalDocuments, report, reportPath (+3 more)

### Community 143 - "session.ts"
Cohesion: 0.23
Nodes (9): credentialRevisionAtom, generation, ProviderId, selectedRoute(), selection(), bindRequest(), resolveRoute(), watchSettings() (+1 more)

### Community 144 - "LibraryCollectionView.tsx"
Cohesion: 0.15
Nodes (19): LibraryCollectionView(), ListAndDetails(), OwnShelf(), SearchedFor(), LibraryDetailContent(), LibraryDetailPane(), CollectionTools(), SavedSearchTools() (+11 more)

### Community 145 - "descriptionHtml.ts"
Cohesion: 0.19
Nodes (15): ItemDetailDescriptionTab(), ItemDetailDescriptionTabProps, show(), breakLines(), completeLists(), descriptionHtml(), isBlank(), isElement() (+7 more)

### Community 146 - "ItemFacts.tsx"
Cohesion: 0.29
Nodes (11): CreatorFact(), ExternalFact(), Fact(), ItemFacts(), ItemFactsProps, LanguageFact(), LicenseFact(), resolveSpokenLanguages() (+3 more)

### Community 147 - "MagicOrganizeModal.tsx"
Cohesion: 0.16
Nodes (11): AddToCollectionModalProps, MagicOrganizeModal(), MagicOrganizeModalProps, SuggestionGroup(), SuggestionGroupProps, aiReadyAtom, addItemsToCollectionAtom, createCollectionAtom (+3 more)

### Community 148 - "run"
Cohesion: 0.38
Nodes (12): steps, steps, steps, steps, steps, steps, id, if (+4 more)

### Community 149 - "itemFacts.ts"
Cohesion: 0.17
Nodes (21): Row(), FileRow(), formatFileMeta(), ItemDetailFilesTab(), RestrictedFileRow(), JotaiStore, runTransfer(), TransferSpec (+13 more)

### Community 150 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, cmdk@^1.1.1, dompurify@^3.5.1, jotai@^2.14.0, lucide-react@^1.51.0, react@^19.3.0, @tanstack/react-query@^5.104.1, zod@^4.6.7 (+2 more)

### Community 151 - "code-graphs.mjs"
Cohesion: 0.26
Nodes (12): env, git(), INSTALL, nameReport(), reportAge(), root, run(), say() (+4 more)

### Community 152 - "readAloud.test.tsx"
Cohesion: 0.13
Nodes (8): cancel, finishLast(), last(), spoken, store, Utterance, Voice, voices

### Community 153 - "store/scriptorium.ts"
Cohesion: 0.26
Nodes (11): uuid@^14.0.2, uuid, addDocumentToWorksetAtom, clearScriptoriumAtom, createWorksetAtom, deleteWorksetAtom, removeDocumentFromWorksetAtom, updateDocumentNotesAtom (+3 more)

### Community 154 - "index.tsx"
Cohesion: 0.09
Nodes (16): AppearanceManager(), findOutsideLink(), useLinkTarget(), bootstrap(), openRouterReturn, root, rootElement, react-dom@^19.3.0 (+8 more)

### Community 155 - "WebArchiveView.tsx"
Cohesion: 0.12
Nodes (15): WebArchiveView, AddressForm(), handleSubmit(), waybackHistoryAtom, WebArchiveView(), sharedAddressAtom, closest, show() (+7 more)

### Community 156 - "PlayerSession.tsx"
Cohesion: 0.26
Nodes (9): PlayerSession(), useSleepTimer(), useStartedAt(), useSpeed(), nextTrackAtom, playerVolumeAtom, prevTrackAtom, skip() (+1 more)

### Community 157 - "ErrorBoundary.tsx"
Cohesion: 0.18
Nodes (5): ErrorBoundary, Props, State, ErrorBoundaryFallback(), PERSIST_INDEXEDDB_KEYS

### Community 158 - "dialogs.spec.ts"
Cohesion: 0.22
Nodes (5): DIALOGS, openBulkAction(), openLibraryList(), VIEWPORTS, findUnreachable()

### Community 159 - "archiveFixtures.ts"
Cohesion: 0.22
Nodes (7): start(), fulfillArchive(), json(), libraryItem(), LONG_DESCRIPTION, LONG_TITLE, MEDIATYPES

### Community 160 - "🟢 Low Priority (Nice-to-Have)"
Cohesion: 0.18
Nodes (11): L10: Linting strategy — Biome only, L1: Bundle size budget — addressed, L2: `pnpm audit` in CI pipeline — addressed, L3: Console logging — partially addressed, L4: PWA manifest only had SVG/base64 icons — addressed, L5: PWA manifest screenshots incomplete — addressed, L6: No CONTRIBUTING.md — addressed, L7: RecRoom GameFinder component complexity — addressed (+3 more)

### Community 161 - "StorytellerView.test.tsx"
Cohesion: 0.20
Nodes (11): StorytellerView, useStoryteller(), StorytellerView(), choose(), field(), generate, press(), saved() (+3 more)

### Community 162 - "Design"
Cohesion: 0.20
Nodes (9): Colors, Covers, Design, Icons, Name, Not allowed, Steps, Type (+1 more)

### Community 163 - "with"
Cohesion: 0.20
Nodes (10): with, cache, if-no-files-found, include-hidden-files, name, node-version, overwrite, path (+2 more)

### Community 164 - "Internet Archive Explorer"
Cohesion: 0.20
Nodes (10): Architecture, Contributing and project information, Get started, GitHub Pages deployment, Internet Archive Explorer, Optional integrations, Privacy and security, PWA, accessibility, and offline use (+2 more)

### Community 165 - "AIArchiveView.tsx"
Cohesion: 0.24
Nodes (8): AIArchiveList(), NothingFound(), AIArchiveNav(), linkTo(), LANGUAGE_NAMES, ShelfGroup(), AIArchiveView(), useShelfName()

### Community 166 - "requestQueue.ts"
Cohesion: 0.27
Nodes (5): archiveOrgQueue, HostRequestQueue, QueueItem, resetArchiveOrgQueueForTests(), withArchiveOrgConcurrency()

### Community 167 - "TagsOverview.tsx"
Cohesion: 0.22
Nodes (14): RenameForm(), SameTags(), TagRow(), TagRowProps, TagsOverview(), useMergeTags(), LabelHeading(), add() (+6 more)

### Community 168 - "RichTextEditor.tsx"
Cohesion: 0.20
Nodes (11): NotesEditor(), NotesEditorProps, TagsEditorProps, RichTextEditor(), handleCommand(), RichTextEditorProps, ToolbarButton(), AutosaveStatus (+3 more)

### Community 169 - "GeminiModelSelector"
Cohesion: 0.33
Nodes (8): GeminiModelSelector(), applyModel(), pick(), applyCustom(), ariaProps, chooseCustom(), field(), Harness()

### Community 170 - "jobs"
Cohesion: 0.22
Nodes (9): name, runs-on, timeout-minutes, jobs, build-bundle, unit, name, runs-on (+1 more)

### Community 171 - "env"
Cohesion: 0.22
Nodes (9): ANALYZE, ARTIFACT_DIGEST, CI, PLAYWRIGHT_BASE_PATH, RUN_ATTEMPT, SOURCE_SHA, VITE_BASE_PATH, VITE_GOOGLE_CLIENT_ID (+1 more)

### Community 172 - "useCommands.tsx"
Cohesion: 0.08
Nodes (26): [1.3.15] - 2026-10-03, Added, CommandPalette(), GROUPS, Row(), CYCLE, THEME_ICONS, ThemeToggleProps (+18 more)

### Community 173 - "tailwind.config.js"
Cohesion: 0.25
Nodes (7): tailwindcss@^3.4.19, @tailwindcss/typography@^0.5.19, tailwindcss, @tailwindcss/typography, scale(), SHADES, token()

### Community 174 - "Header.tsx"
Cohesion: 0.11
Nodes (19): BrandLogo(), FilterButton(), Header(), HeaderProps, isInChoiceLayer(), PhoneTopBar(), RandomGameButton(), roll() (+11 more)

### Community 175 - "serviceWorkerRegister.test.ts"
Cohesion: 0.18
Nodes (5): MessageEventLike, serviceWorkerScript, Message, openPage(), ScriptElement

### Community 177 - "vercel.json"
Cohesion: 0.25
Nodes (7): buildCommand, framework, headers, installCommand, outputDirectory, rewrites, $schema

### Community 178 - "Release Process"
Cohesion: 0.29
Nodes (6): Hotfixes, Pre-release Checks, Related, Release Process, Steps, Versioning

### Community 179 - "changelog"
Cohesion: 0.29
Nodes (6): labels, title, changelog, categories, exclude, labels

### Community 180 - "sbom-lockfile"
Cohesion: 0.29
Nodes (7): sbom-lockfile, permissions, contents, name, permissions, runs-on, timeout-minutes

### Community 181 - "follow"
Cohesion: 0.38
Nodes (5): follow(), goToPlace(), isWaitingForPlace(), leave(), saveLatest()

### Community 182 - "FilmScreen.tsx"
Cohesion: 0.29
Nodes (9): useSubtitleLabel(), Film, FilmScreen(), nameOf(), NextPart(), NO_SUBTITLES, SubtitleTrack(), useFilmSession() (+1 more)

### Community 183 - "Third-Party Notices"
Cohesion: 0.29
Nodes (6): Anybody, Atkinson Hyperlegible Next, Bundled fonts, Icons, Production dependency inventory, Third-Party Notices

### Community 184 - "HomeWall.tsx"
Cohesion: 0.27
Nodes (8): HomeWall(), SHELF, MediaObject(), MediaObjectName, OBJECTS, handleClick(), Click, isPlainClick()

### Community 185 - "[1.4.0] - 2026-12-26"
Cohesion: 0.33
Nodes (6): [1.4.0] - 2026-12-26, Added, Changed, Fixed, Known limits, Security

### Community 186 - "Code graphs"
Cohesion: 0.33
Nodes (5): Code graphs, Commands, Rules, Set up, The tests of a change

### Community 187 - "contact_links"
Cohesion: 0.33
Nodes (5): blank_issues_enabled, contact_links, about, name, url

### Community 188 - "ci-gate"
Cohesion: 0.33
Nodes (6): if, name, needs, runs-on, timeout-minutes, ci-gate

### Community 189 - "ref_node_url"
Cohesion: 0.08
Nodes (22): concurrency, cancel-in-progress, group, name, on, pull_request, push, workflow_dispatch (+14 more)

### Community 190 - "openrouter.ts"
Cohesion: 0.29
Nodes (10): answer, finishOf(), imageSchema, payload(), readPayload(), readReply(), strictSchema(), validate() (+2 more)

### Community 191 - "GeminiKeyPrompt.tsx"
Cohesion: 0.27
Nodes (6): GeminiKeyPrompt(), GeminiKeyPromptProps, StoryFinds(), StoryForm(), StoryFormProps, SUGGESTIONS

### Community 192 - "assist"
Cohesion: 0.40
Nodes (5): source, assist, actions, enabled, organizeImports

### Community 193 - "[1.3.1] - 2026-10-02"
Cohesion: 0.40
Nodes (5): [1.3.1] - 2026-10-02, Added, Changed, Fixed, Fixed

### Community 194 - "[Unreleased]"
Cohesion: 0.40
Nodes (5): Added, Changed, Fixed, Security, [Unreleased]

### Community 195 - "resetAppOfflineCache"
Cohesion: 0.60
Nodes (4): ask(), clearAppCaches(), resetAppOfflineCache(), unregisterAppWorker()

### Community 196 - "PULL_REQUEST_TEMPLATE.md"
Cohesion: 0.40
Nodes (4): Checklist, Description, How Has This Been Tested?, Type of Change

### Community 197 - "cross-browser-smoke"
Cohesion: 0.40
Nodes (5): name, needs, runs-on, timeout-minutes, cross-browser-smoke

### Community 198 - "e2e-a11y"
Cohesion: 0.40
Nodes (5): name, needs, runs-on, timeout-minutes, e2e-a11y

### Community 199 - "lighthouse"
Cohesion: 0.40
Nodes (5): lighthouse, name, needs, runs-on, timeout-minutes

### Community 200 - "security"
Cohesion: 0.40
Nodes (5): security, name, runs-on, steps, timeout-minutes

### Community 201 - "static-analysis"
Cohesion: 0.40
Nodes (5): static-analysis, name, runs-on, steps, timeout-minutes

### Community 202 - "ToastContext.tsx"
Cohesion: 0.33
Nodes (7): ICONS, Toast(), ToastList(), ToastContext, ToastContextType, ToastMessage, ToastType

### Community 203 - "useSubtitles.ts"
Cohesion: 0.31
Nodes (7): findLike(), keyOf(), loadWebVtt(), useSubtitles(), useTextAddress(), toWebVtt(), webVttTimes()

### Community 204 - "[1.1.0] - 2026-07-12"
Cohesion: 0.50
Nodes (4): [1.1.0] - 2026-07-12, Added, Changed, Fixed

### Community 205 - "speak"
Cohesion: 0.38
Nodes (9): speak(), finish(), leave(), say(), sayNext(), stop(), waitForStart(), SpeakOptions (+1 more)

### Community 206 - "[1.3.14] - 2026-10-03"
Cohesion: 0.50
Nodes (3): [1.3.14] - 2026-10-03, Added, Changed

### Community 208 - "ReaderPanes.tsx"
Cohesion: 0.31
Nodes (7): clampWidth(), Pane, ReaderPanes(), ReaderPanesProps, ResizeHandle(), drag(), startPane()

### Community 209 - "archiveService.test.ts"
Cohesion: 0.36
Nodes (5): validMetadataPayload, validSearchPayload, SERVICE_I18N, mergeSwCacheExposeHeaders(), SW_CACHE_TIME_HEADER

### Community 210 - "storyFinds.ts"
Cohesion: 0.38
Nodes (6): add(), describe(), MOST_STORY_FINDS, short(), storyPrompt(), toStoryFind()

### Community 211 - "pnpm"
Cohesion: 0.67
Nodes (3): ignoreCves, pnpm, auditConfig

### Community 223 - "Not Obvious From the Code"
Cohesion: 0.33
Nodes (6): July 2026 — Production Cache & Thumbnail Fix (v1.3.0), Commands, Not Obvious From the Code, Parent / Host CLAUDE.md, Short Reference for Agents, getArchiveThumbnailUrl()

### Community 224 - "useInsight"
Cohesion: 0.60
Nodes (5): dayOf(), findToday(), useInsight(), ask(), keyOfToday()

### Community 225 - "ArchiveServiceError"
Cohesion: 0.50
Nodes (4): [1.0.2] - 2026-06-15, Added, Changed, ArchiveServiceError

### Community 226 - "CacheManager.test.tsx"
Cohesion: 0.50
Nodes (3): addToast, clearAllCaches, getCacheStats

### Community 228 - "[1.3.16] - 2026-10-03"
Cohesion: 0.67
Nodes (3): [1.3.16] - 2026-10-03, Changed, Notes

### Community 229 - "[1.3.7] - 2026-10-02"
Cohesion: 0.67
Nodes (3): [1.3.7] - 2026-10-02, Added, Changed

## Knowledge Gaps
- **20 isolated node(s):** `Summary`, `Entities`, `ImageAnalysis`, `DailyInsight`, `Story` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1729 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `jotai` to `audioPlayer.ts`, `ContentCarousel.tsx`, `store/index.ts`, `aiArchive.ts`, `useBooksSearch.ts`, `Icon`, `store/progress.ts`, `useGameFinder.ts`, `types_mediatype`, `useLanguage`, `store/app.ts`, `App.tsx`, `archiveService.ts`, `lucide-react`, `ref_node_fs`, `useStartFinds.ts`, `RecRoom.test.tsx`, `persistStorage.ts`, `serviceWorker.ts`, `ItemDetailLayout.tsx`, `package.json`, `publicDomainDay.test.tsx`, `aiService.ts`, `shelves.test.tsx`, `ChoiceField.tsx`, `interests.ts`, `signIn.ts`, `mediaUtils.ts`, `UploaderHubView.tsx`, `trust.test.tsx`, `ArchiveItemSummary`, `.constructor`, `archiveSchemas.ts`, `useMediaSession.ts`, `DownloadManager.tsx`, `dataService.ts`, `Modal`, `cacheService.ts`, `DailyInsight.tsx`, `useGeminiAuth.ts`, `useUploaderStats.ts`, `itemLanguages.ts`, `check-asset-provenance.mjs`, `MotifShelf.tsx`, `backupSchemas.ts`, `AudioPlayer.tsx`, `ArchiveMetadata`, `affected-tests.mjs`, `subtitles.ts`, `MediaType`, `foldLanguage`, `sync-locales.mjs`, `AIGenerationType`, `textPlaces.ts`, `check-lockfile-sbom.mjs`, `uploaderAccount.test.tsx`, `OpenRouterSettings.tsx`, `favorites.ts`, `SavedPage.tsx`, `MotifShelf.tsx`, `errors.ts`, `ReadAloudBar.tsx`, `ReadableText.tsx`, `catalog.ts`, `geminiApiKeyStorage.ts`, `HelpQuestions.tsx`, `modalAtom`, `vite.config.js`, `createIdbMock`, `difficultMaterial.ts`, `gamePanel.test.tsx`, `uploaderPages.test.tsx`, `MyArchiveView.test.tsx`, `imageUtils.ts`, `textAreas.test.ts`, `ToastProvider`, `fetchWithRetry`, `LibraryCollectionView.tsx`, `descriptionHtml.ts`, `MagicOrganizeModal.tsx`, `itemFacts.ts`, `readAloud.test.tsx`, `index.tsx`, `WebArchiveView.tsx`, `StorytellerView.test.tsx`, `requestQueue.ts`, `RichTextEditor.tsx`, `GeminiModelSelector`, `useCommands.tsx`, `Header.tsx`, `serviceWorkerRegister.test.ts`, `ref_node_url`, `archiveService.test.ts`, `CacheManager.test.tsx`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `useLanguage()` (e.g. with `UI/UX` and `Post-Unreleased — May 2026 CI-Green Wrap-up`) actually correct?**
  _`useLanguage()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Summary`, `Entities`, `ImageAnalysis` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.07858807858807859 - nodes in this community are weakly interconnected._
- **Why does `useLanguage()` connect `useLanguage` to `react`, `audioPlayer.ts`, `LibraryItemList.tsx`, `ContentCarousel.tsx`, `store/index.ts`, `AppearanceSettings.tsx`, `aiArchive.ts`, `useBooksSearch.ts`, `Icon`, `useGameFinder.ts`, `types_mediatype`, `store/app.ts`, `App.tsx`, `archiveService.ts`, `lucide-react`, `ImageDetailModal.tsx`, `useStartFinds.ts`, `RecRoom.test.tsx`, `AGENTS.md — Internet Archive Explorer`, `ItemDetailLayout.tsx`, `publicDomainDay.test.tsx`, `shelves.test.tsx`, `ChoiceField.tsx`, `interests.ts`, `signIn.ts`, `mediaUtils.ts`, `UploaderHubView.tsx`, `EmulatorModal.tsx`, `trust.test.tsx`, `Development Guidelines`, `ArchiveItemSummary`, `DownloadManager.tsx`, `AIToolsTab.tsx`, `Modal`, `cacheService.ts`, `useToast`, `DailyInsight.tsx`, `Profile`, `useGeminiAuth.ts`, `useUploaderStats.ts`, `MotifShelf.tsx`, `AudioPlayer.tsx`, `jotai`, `ArchiveMetadata`, `Architecture`, `MediaType`, `BooksFilterBar.tsx`, `SourceGuide.tsx`, `uploaderAccount.test.tsx`, `OpenRouterSettings.tsx`, `favorites.ts`, `SavedPage.tsx`, `MotifShelf.tsx`, `ReadAloudBar.tsx`, `controls.tsx`, `ReadableText.tsx`, `PlaylistPanel.tsx`, `ModalManager.tsx`, `Audit Report — Internet Archive Explorer`, `RecRoomView.tsx`, `HelpQuestions.tsx`, `FilterPanel.tsx`, `modalAtom`, `difficultMaterial.ts`, `gamePanel.test.tsx`, `uploaderPages.test.tsx`, `MyArchiveView.test.tsx`, `useReadingVoice.ts`, `FilmOptions.tsx`, `ToastProvider`, `fetchWithRetry`, `LibraryCollectionView.tsx`, `descriptionHtml.ts`, `ItemFacts.tsx`, `MagicOrganizeModal.tsx`, `itemFacts.ts`, `WebArchiveView.tsx`, `ErrorBoundary.tsx`, `StorytellerView.test.tsx`, `AIArchiveView.tsx`, `TagsOverview.tsx`, `RichTextEditor.tsx`, `GeminiModelSelector`, `useCommands.tsx`, `Header.tsx`, `FilmScreen.tsx`, `HomeWall.tsx`, `GeminiKeyPrompt.tsx`, `ReaderPanes.tsx`, `useInsight`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **Should `audioPlayer.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `audioPlayer.ts`, `LibraryItemList.tsx`, `ContentCarousel.tsx`, `store/index.ts`, `AppearanceSettings.tsx`, `aiArchive.ts`, `useBooksSearch.ts`, `Icon`, `store/progress.ts`, `useGameFinder.ts`, `types_mediatype`, `useLanguage`, `store/app.ts`, `App.tsx`, `archiveService.ts`, `lucide-react`, `ImageDetailModal.tsx`, `useStartFinds.ts`, `RecRoom.test.tsx`, `readAloud.test.tsx`, `ItemDetailLayout.tsx`, `package.json`, `publicDomainDay.test.tsx`, `shelves.test.tsx`, `ChoiceField.tsx`, `interests.ts`, `mediaUtils.ts`, `UploaderHubView.tsx`, `EmulatorModal.tsx`, `trust.test.tsx`, `ArchiveItemSummary`, `useMediaSession.ts`, `DownloadManager.tsx`, `AIToolsTab.tsx`, `useDetailPlayback.ts`, `Modal`, `cacheService.ts`, `useToast`, `DailyInsight.tsx`, `Profile`, `useGeminiAuth.ts`, `useUploaderStats.ts`, `MotifShelf.tsx`, `AudioPlayer.tsx`, `jotai`, `ArchiveMetadata`, `MediaType`, `BooksFilterBar.tsx`, `SourceGuide.tsx`, `textPlaces.ts`, `uploaderAccount.test.tsx`, `OpenRouterSettings.tsx`, `favorites.ts`, `SavedPage.tsx`, `MotifShelf.tsx`, `ReadAloudBar.tsx`, `controls.tsx`, `ReadableText.tsx`, `PlaylistPanel.tsx`, `ModalManager.tsx`, `RecRoomView.tsx`, `HelpQuestions.tsx`, `useAudioElement.ts`, `FilterPanel.tsx`, `modalAtom`, `difficultMaterial.ts`, `gamePanel.test.tsx`, `uploaderPages.test.tsx`, `MyArchiveView.test.tsx`, `utils/games.ts`, `useReadingVoice.ts`, `FilmOptions.tsx`, `LibraryCollectionView.tsx`, `descriptionHtml.ts`, `ItemFacts.tsx`, `MagicOrganizeModal.tsx`, `itemFacts.ts`, `dependencies`, `store/scriptorium.ts`, `index.tsx`, `WebArchiveView.tsx`, `PlayerSession.tsx`, `ErrorBoundary.tsx`, `StorytellerView.test.tsx`, `AIArchiveView.tsx`, `TagsOverview.tsx`, `RichTextEditor.tsx`, `GeminiModelSelector`, `useCommands.tsx`, `Header.tsx`, `FilmScreen.tsx`, `HomeWall.tsx`, `GeminiKeyPrompt.tsx`, `ToastContext.tsx`, `useSubtitles.ts`, `ReaderPanes.tsx`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._