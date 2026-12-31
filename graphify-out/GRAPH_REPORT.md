# Graph Report - graphs  (2026-12-31)

## Corpus Check
- 772 files · ~304,918 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: (none) 13, .toml 1, .example 1)

## Summary
- 4979 nodes · 15184 edges · 223 communities (209 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 211 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `56df90ee`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- react
- jotai
- LibraryItemList.tsx
- ContentCarousel.tsx
- store/index.ts
- SettingsView.tsx
- EmptyState
- @tanstack/react-query
- Icon
- store/progress.ts
- AIInsightPanel.tsx
- types_mediatype
- ExplorerView.tsx
- store/app.ts
- sw.js
- useLanguage
- archiveService.ts
- lucide-react
- ref_node_fs
- ImageDetailModal.tsx
- useStartFinds.ts
- RecRoomView.tsx
- readAloud.test.tsx
- index.tsx
- AGENTS.md — Internet Archive Explorer
- serviceWorker.ts
- ItemDetailLayout.tsx
- package.json
- Spinner
- steps
- gamePanel.test.tsx
- aiService.ts
- shelves.test.tsx
- ChoiceField.tsx
- interests.ts
- signIn.ts
- AppHistory
- mediaUtils.ts
- UploaderHubView.tsx
- EmulatorModal.tsx
- similarFinds.ts
- scripts
- Development Guidelines
- suspicious
- Changelog
- AddToScriptoriumModal.tsx
- .constructor
- archiveSchemas.ts
- useMediaSession.ts
- DownloadManager.tsx
- audioPlayer.spec.ts
- types.ts
- dataService.ts
- useDetailPlayback.ts
- PlaylistPanel.tsx
- safeStorage.ts
- cacheService.ts
- appHistory.ts
- i18n.ts
- aiArchive.ts
- uploaderPages.test.tsx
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
- App.tsx
- 🟢 Low Priority (Nice-to-Have)
- ResultsHeader.tsx
- ArchiveMetadata
- pages-smoke.yml
- affected-tests.mjs
- compilerOptions
- prune-deployments.yml
- subtitles.ts
- Architecture
- bookLending.ts
- BooksFilterBar.tsx
- sourceGuide.ts
- sync-locales.mjs
- trust.test.tsx
- AIGenerationType
- textPlaces.ts
- check-lockfile-sbom.mjs
- uploaderAccount.test.tsx
- OpenRouterSettings.tsx
- favorites.ts
- SavedPage.tsx
- offline.spec.ts
- Included license and notice texts
- itemFacts.ts
- errors.ts
- mockArchive
- formatter
- BookReaderModal.tsx
- View
- vitest
- overrides
- generate-third-party-notices.mjs
- rules
- ReadableText.tsx
- ProfileCard.tsx
- updates
- ModalManager.tsx
- capture-pwa-screenshots.mjs
- catalog.ts
- geminiApiKeyStorage.ts
- Audit Report — Internet Archive Explorer
- queryBuilder.ts
- biome.json
- README.md
- HelpQuestions.tsx
- Deployment Guide — Internet Archive Explorer
- @playwright/test
- useAudioElement.ts
- ItemDetailFilesTab.tsx
- FilterPanel.tsx
- Contributing to Internet Archive Explorer
- build-fonts.py
- notices.test.tsx
- vite.config.js
- createIdbMock
- HubErrorBoundary
- designTokens.test.ts
- bug_report.yml
- MediaType
- MyArchiveView.test.tsx
- WebArchiveView.test.tsx
- imageUtils.ts
- textAreas.test.ts
- feature_request.yml
- useReadingVoice.ts
- generate-brand-assets.mjs
- generate-pwa-assets.mjs
- FilmOptions.tsx
- ToastProvider
- startFinds.test.tsx
- check-bundle-size.mjs
- session.ts
- LibraryView.test.tsx
- descriptionHtml.ts
- ItemFacts.tsx
- ConnectAccount.tsx
- run
- fileDownload.ts
- dependencies
- code-graphs.mjs
- library.test.ts
- languageSwitch.test.tsx
- leavePage.ts
- sharedLink.ts
- useDocumentText.ts
- publicDomainDay.test.tsx
- dialogs.spec.ts
- archiveFixtures.ts
- HelpView.test.tsx
- StorytellerView.test.tsx
- Design
- with
- Internet Archive Explorer
- zod
- requestQueue.ts
- tagInsights.ts
- RichTextEditor.tsx
- GeminiModelSelector
- jobs
- env
- CommandPalette.test.tsx
- tailwind.config.js
- Header.test.tsx
- serviceWorkerRegister.test.ts
- createIndexedDBCache
- vercel.json
- Release Process
- changelog
- sbom-lockfile
- follow
- storyteller.ts
- Third-Party Notices
- scrollPlaces.ts
- [1.4.0] - 2026-12-26
- Code graphs
- contact_links
- ci-gate
- on
- withTexts.ts
- brandLogo.test.tsx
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
- useImageKeys.ts
- getInitialActiveView
- [1.1.0] - 2026-07-12
- [1.3.0] - 2026-07-12
- [1.3.14] - 2026-10-03
- VisibleObserver
- [1.0.0] - 2026-04-14
- Changed
- pnpm
- vite-env.d.ts
- postCreate.sh
- SBOM.md
- check-asset-provenance.d.mts
- check-lockfile-sbom.d.mts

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
- `Added` --references--> `useCommands()`  [INFERRED]
  CHANGELOG.md → hooks/useCommands.tsx
- `Added` --references--> `useExplorerSearch()`  [INFERRED]
  CHANGELOG.md → hooks/useExplorerSearch.ts

## Import Cycles
- 2-file cycle: `store/persistStorage.ts -> store/safeStorage.ts -> store/persistStorage.ts`

## Communities (223 total, 14 thin omitted)

### Community 0 - "react"
Cohesion: 0.06
Nodes (61): ConfirmationModalProps, ErrorBoundaryFallbackProps, Rights(), RightsLink(), InstallBanner(), later(), start(), AddTagsModal() (+53 more)

### Community 1 - "jotai"
Cohesion: 0.05
Nodes (61): AudioPlayer(), openerOf(), lazyPanel(), OpenerProps, OptionsButton(), PanelName, PanelProps, PANELS (+53 more)

### Community 2 - "LibraryItemList.tsx"
Cohesion: 0.06
Nodes (63): LibraryCollectionView(), OwnShelf(), SearchedFor(), EmptyLibrary(), LibraryAi(), LibraryDashboard(), shelf(), KeepSearch() (+55 more)

### Community 3 - "ContentCarousel.tsx"
Cohesion: 0.07
Nodes (43): SourceItemCard(), AudioFind(), LOADING_KINDS, HowFar(), StartedFind(), useGoOn(), goOn(), CheckBox() (+35 more)

### Community 4 - "store/index.ts"
Cohesion: 0.07
Nodes (55): CustomModelField(), handleApply(), CustomModelFieldProps, GeminiModelSelectorProps, PRESET_IDS, uuid@^14.0.2, uuid, clearAIArchiveAtom (+47 more)

### Community 5 - "SettingsView.tsx"
Cohesion: 0.08
Nodes (49): ApiKeyInput(), GoogleLoginButton(), AreaButtonProps, AccessibilitySettings(), AiSettings(), GeminiSettings(), PROVIDERS, ProviderSetting() (+41 more)

### Community 6 - "EmptyState"
Cohesion: 0.07
Nodes (43): AIArchiveDetailContent(), AIArchiveDetailPane(), Content(), Sources(), AIArchiveItemCard, AIArchiveList(), NothingFound(), SORTS (+35 more)

### Community 7 - "@tanstack/react-query"
Cohesion: 0.07
Nodes (38): [1.0.1] - 2026-05-24, Added, Changed, roll(), dedupeItems(), getNextBooksPage(), getTotalResults(), useBooksSearch() (+30 more)

### Community 8 - "Icon"
Cohesion: 0.07
Nodes (43): CommandPalette(), GROUPS, Row(), PartFacts(), PartRow(), Emulate, isUnplayableGame(), ItemActions() (+35 more)

### Community 9 - "store/progress.ts"
Cohesion: 0.08
Nodes (45): MEDIA_EVENTS, Tracker, useMediaProgress(), idsOf(), partsOf(), StartedFind, stateOf(), toStartedFinds() (+37 more)

### Community 10 - "AIInsightPanel.tsx"
Cohesion: 0.08
Nodes (40): AiFailure(), AiTask(), AiTaskProps, AiWorking(), AskText(), ask(), show(), FoundNames() (+32 more)

### Community 11 - "types_mediatype"
Cohesion: 0.10
Nodes (38): ConnectAccountProps, useNameSearch(), ResultsGrid(), HoldingsProps, ProfileHoldings(), ProfileList(), ProfileSectionProps, UploaderCollections() (+30 more)

### Community 12 - "ExplorerView.tsx"
Cohesion: 0.09
Nodes (40): ContentCarousel(), renderRow(), LoadError(), Contributors(), MoreUploads(), SECTION_ICONS, SelectedSource(), SourceGuide() (+32 more)

### Community 13 - "store/app.ts"
Cohesion: 0.08
Nodes (36): ARCHIVE_TARGET, OWN_TARGETS, PROFILE_TARGET, SearchTarget, activeViewAtom, currentModalTypeAtom, KNOWN_VIEWS, profileReturnViewAtom (+28 more)

### Community 14 - "sw.js"
Cohesion: 0.08
Nodes (51): answerFor(), API_HOSTNAMES, APP_FILES, appFileCaches(), askTabs(), cleanUpSometimes(), evictLRUFromCache(), filesWithHash() (+43 more)

### Community 15 - "useLanguage"
Cohesion: 0.09
Nodes (37): AppContent(), PageSpinner(), BrandLogo(), FilterButton(), Header(), HeaderProps, isInChoiceLayer(), PhoneTopBar() (+29 more)

### Community 16 - "archiveService.ts"
Cohesion: 0.09
Nodes (40): [1.0.2] - 2026-06-15, Added, Changed, useAccount(), accountFilters(), ArchiveRequestOptions, ArchiveServiceError, archiveUrl() (+32 more)

### Community 17 - "lucide-react"
Cohesion: 0.08
Nodes (37): HandoffFormProps, PlannedHandoff, AddDocumentModal(), AddDocumentModalProps, DocumentListItem(), DocumentListItemProps, DocumentReader(), DocumentReaderProps (+29 more)

### Community 18 - "ref_node_fs"
Cohesion: 0.05
Nodes (31): concurrency, cancel-in-progress, group, name, PATTERN, subject, TYPES, listedIcons (+23 more)

### Community 19 - "ImageDetailModal.tsx"
Cohesion: 0.11
Nodes (35): Answer, InsightSource, AnalysisPanel(), AnalysisPanelProps, Conversation, ImageAnalysis(), handleAnalyze(), handleAskFollowUp() (+27 more)

### Community 20 - "useStartFinds.ts"
Cohesion: 0.07
Nodes (34): askEach(), loadAdded(), loadPopular(), loadStored(), PopularFinds, useAddedOnThisDay(), hubTrendingCache, JAPANESE_RELOCATION (+26 more)

### Community 21 - "RecRoomView.tsx"
Cohesion: 0.08
Nodes (34): GameFilterBar(), GameFinder(), GameRow(), GameRowProps, GameShelf(), LoadedShelf(), LoadingGames(), WhenNear() (+26 more)

### Community 22 - "readAloud.test.tsx"
Cohesion: 0.06
Nodes (34): Place, ReadAloudOptions, usePlace(), goTo(), useReadAloud(), useReader(), useSentences(), speak() (+26 more)

### Community 23 - "index.tsx"
Cohesion: 0.07
Nodes (29): App(), ToastBridge(), ErrorBoundary, Props, State, ErrorBoundaryFallback(), bootstrap(), openRouterReturn (+21 more)

### Community 24 - "AGENTS.md — Internet Archive Explorer"
Cohesion: 0.04
Nodes (44): 0. Current Work (order set by the owner, 29 December 2026), 10. Known Tech Debt (do not enlarge), 11. Hello-World Smoke, 12. External APIs, 1. Project Overview, 2. Technology Stack, 3. Project Structure, 4. Build, Dev, and Test Commands (+36 more)

### Community 25 - "serviceWorker.ts"
Cohesion: 0.07
Nodes (23): AS_COVER, expectUntouched(), ScriptElement, serviceWorkerRegistrationScript, CONTENT, german, HTML, names() (+15 more)

### Community 26 - "ItemDetailLayout.tsx"
Cohesion: 0.10
Nodes (34): BookLendingPanel(), ContextNote(), FilmParts(), Film, FilmScreen(), nameOf(), NextPart(), NO_SUBTITLES (+26 more)

### Community 27 - "package.json"
Cohesion: 0.06
Nodes (43): devDependencies, autoprefixer@^10.6.1, @axe-core/playwright@^4.13.0, @biomejs/biome@^2.5.15, gh-pages@^6.3.0, jsdom@^26.1.0, @playwright/test@^1.63.0, postcss@^8.5.23 (+35 more)

### Community 28 - "Spinner"
Cohesion: 0.09
Nodes (28): GameGrid(), GameResults(), NoGames(), ImageDetailModalContent(), ImageCredit(), ImageStage(), Picture(), ViewerToolbar() (+20 more)

### Community 29 - "steps"
Cohesion: 0.05
Nodes (42): cancel-in-progress, group, queue, concurrency, environment, if, permissions, runs-on (+34 more)

### Community 30 - "gamePanel.test.tsx"
Cohesion: 0.07
Nodes (33): BestResult(), GamePanel(), Key(), KeyCard(), AutosaveStatus, useAutosavedText(), addLibraryItemAtom, newLibraryItem() (+25 more)

### Community 31 - "aiService.ts"
Cohesion: 0.09
Nodes (34): generateJson(), generateText(), analyzeImage(), answerFromText(), askAboutImage(), extractEntities(), findLibraryConnections, generateFilmDoubleFeatureConcept (+26 more)

### Community 32 - "shelves.test.tsx"
Cohesion: 0.14
Nodes (27): AIInsightPanel(), AiCorner(), AiCornerProps, DailyFind(), DailyFindProps, SHAPES, LoadedShelf(), Shelf() (+19 more)

### Community 33 - "ChoiceField.tsx"
Cohesion: 0.09
Nodes (31): ConfirmationModal(), CompareImages(), Side(), AddToCollectionModal(), ChoiceDialog(), move(), ChoiceField(), ChoiceOptionLeading() (+23 more)

### Community 34 - "interests.ts"
Cohesion: 0.09
Nodes (31): InterestPickerProps, showAll(), SuggestionShelfProps, NO_TOPICS, useInterests(), pickedInterestsAtom, searchHistoryAtom, answers (+23 more)

### Community 35 - "signIn.ts"
Cohesion: 0.09
Nodes (37): SignInAction(), authorization(), absent, appMarker, Attempt, attemptSchema, base64Url(), CALLBACK_FIELDS (+29 more)

### Community 36 - "AppHistory"
Cohesion: 0.11
Nodes (16): AppHistory, leave(), openViewDialogs(), differOnlyInWords(), changePage(), firstStep(), Move, moveTo() (+8 more)

### Community 37 - "mediaUtils.ts"
Cohesion: 0.12
Nodes (35): titles(), AUDIO_EXTENSIONS, AUDIO_FORMAT_PRIORITY, compareCandidateQuality(), findPlayableAudioFile(), findPlayableAudioFiles(), getAudioRank(), getTrackIdentity() (+27 more)

### Community 38 - "UploaderHubView.tsx"
Cohesion: 0.09
Nodes (25): UploaderHubView, STEPS, Tab, TabButton(), TabButtonProps, TabPanel(), Tabs(), TabsProps (+17 more)

### Community 39 - "EmulatorModal.tsx"
Cohesion: 0.14
Nodes (30): BeforeStart(), EmulatorModal(), enterFullscreen(), LeaveFullscreen(), Machine(), useGameWindow(), handleFullscreen(), WindowButton (+22 more)

### Community 40 - "similarFinds.ts"
Cohesion: 0.10
Nodes (30): hasSomething(), RelatedItems(), Row, SimilarRow(), useSimilarFinds(), Metadata, NO_PROPAGANDA, readableName() (+22 more)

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
Nodes (36): [1.3.10] - 2026-10-03, [1.3.11] - 2026-10-03, [1.3.12] - 2026-10-03, [1.3.13] - 2026-10-03, [1.3.15] - 2026-10-03, [1.3.16] - 2026-10-03, [1.3.18] - 2026-10-03, [1.3.19] - 2026-10-03 (+28 more)

### Community 45 - "AddToScriptoriumModal.tsx"
Cohesion: 0.10
Nodes (29): useBookView(), AddToScriptoriumModal(), handleConfirm(), buildNextWorksets(), commitHandoffReconciled(), CompletedState, HandoffCompleted(), HandoffForm() (+21 more)

### Community 46 - ".constructor"
Cohesion: 0.12
Nodes (30): pause(), send(), validateReply(), waitForTurn(), answerSchema, Candidate, FINISH, geminiProvider (+22 more)

### Community 47 - "archiveSchemas.ts"
Cohesion: 0.08
Nodes (30): accountUploadsSchema, archiveFileSchema, archiveItemSummarySchema, archiveMetadataSchema, archiveSearchResponseSchema, closestSnapshotSchema, extractedEntitiesSchema, gameRecommendationsSchema (+22 more)

### Community 48 - "useMediaSession.ts"
Cohesion: 0.10
Nodes (24): addressesOf(), ArchivePicture(), useCover(), ACTIONS, addCover(), follow(), show(), update() (+16 more)

### Community 49 - "DownloadManager.tsx"
Cohesion: 0.13
Nodes (26): BlockedNotice(), DirectLink(), DownloadList(), DownloadManager(), isSettled(), JotaiStore, TransferSpec, activeDownloadCountAtom (+18 more)

### Community 50 - "audioPlayer.spec.ts"
Cohesion: 0.12
Nodes (19): MEDIA, mediaSummary(), mockAudioAlbumRoutes(), mockMedia(), SILENT_WAV, LENDING_MULTI_OL, LENDING_SINGLE_OL, mockBookRoutes() (+11 more)

### Community 51 - "types.ts"
Cohesion: 0.09
Nodes (19): AIToolsTabProps, ContentCarouselProps, EmulatorModalProps, FeatureSlot(), FeatureSlotProps, ImageDetailModalProps, ConfirmProps, ResultsGridProps (+11 more)

### Community 52 - "dataService.ts"
Cohesion: 0.12
Nodes (29): save(), saveFile(), commitBackup(), EXPORTABLE_LANGUAGES, exportAllData(), importData(), libraryArrayToRecord(), MANAGED_STORAGE_KEYS (+21 more)

### Community 53 - "useDetailPlayback.ts"
Cohesion: 0.11
Nodes (23): findMedia(), mediaOf(), NO_FILMS, PlayableMedia, soundingIdAtom, useAutoplay(), useDetailPlayback(), useRecording() (+15 more)

### Community 54 - "PlaylistPanel.tsx"
Cohesion: 0.11
Nodes (25): [1.3.17] - 2026-10-03, Added, PlaylistItemRow(), PlaylistPanel(), PlaylistPanelProps, PlaylistRowProps, formatTrackCreator(), formatTrackSubtitle() (+17 more)

### Community 55 - "safeStorage.ts"
Cohesion: 0.11
Nodes (22): MINUTES, PlayerOptions(), SleepChoice(), SpeedChoice(), Options(), OptionsProps, indexedDbJotaiSyncStorage, isIndexedDbPersistKey() (+14 more)

### Community 56 - "cacheService.ts"
Cohesion: 0.12
Nodes (20): ArchivePage, buildArchivePage(), refreshCachedPage(), useInfiniteArchive(), UseInfiniteArchiveOptions, CachedHubTrendingEntry, CachedSearchEntry, CacheStats (+12 more)

### Community 57 - "appHistory.ts"
Cohesion: 0.13
Nodes (27): ModalState, OpenDialog, Store, viewDialogs, Availability, dialogName(), isLinkable(), isSimpleDialog() (+19 more)

### Community 58 - "i18n.ts"
Cohesion: 0.09
Nodes (24): AreaNamespace, areaTextsAtom, browserLanguageAtom, detectBrowserLanguage(), fetchTexts(), fetchTextsOrEnglish(), findMissing(), isRecord() (+16 more)

### Community 59 - "aiArchive.ts"
Cohesion: 0.08
Nodes (23): AIArchiveDetailContentProps, AIArchiveItemCardProps, DailyInsight(), ask(), generateDailyHistoricalEvent, aiArchiveCountsAtom, aiArchiveSearchQueryAtom, aiArchiveSortAtom (+15 more)

### Community 60 - "uploaderPages.test.tsx"
Cohesion: 0.11
Nodes (24): FollowButton(), MediaShareProps, addressOf(), Figure, Figures(), figuresOf(), FiguresProps, OwnAccount() (+16 more)

### Community 61 - "useGeminiAuth.ts"
Cohesion: 0.15
Nodes (22): base64UrlEncode(), createCodeChallenge(), createCodeVerifier(), TokenResponse, useGeminiAuth(), invalidateAiSession(), forgetRejectedToken(), clearStoredOAuthToken() (+14 more)

### Community 62 - "useUploaderStats.ts"
Cohesion: 0.16
Nodes (23): buildUploaderStatTasks(), countAccount(), countOrZero(), STAT_MEDIA_TYPES, useUploaderStats(), ACCOUNT_NO_FAVORITES, ACCOUNT_WITH_FAVORITES, countWebPages() (+15 more)

### Community 63 - "correctness"
Cohesion: 0.07
Nodes (28): noChildrenProp, noConstantCondition, noConstAssign, noEmptyCharacterClassInRegex, noEmptyPattern, noGlobalObjectCalls, noInnerDeclarations, noInvalidConstructorSuper (+20 more)

### Community 64 - "itemLanguages.ts"
Cohesion: 0.14
Nodes (25): keep(), ItemLanguages(), problemOf(), autonyms, catalog(), cleanLanguageToken(), DisplayLocale, displayNamesCache (+17 more)

### Community 65 - "analyze"
Cohesion: 0.07
Nodes (27): name, runs-on, steps, strategy, timeout-minutes, jobs, analyze, language (+19 more)

### Community 66 - "connection.ts"
Cohesion: 0.15
Nodes (21): useFailureToast(), useOpenRouterCatalog(), useVerifyOpenRouter(), verify(), requestJson(), fetchCatalog(), checkWorker(), connect() (+13 more)

### Community 67 - "check-asset-provenance.mjs"
Cohesion: 0.15
Nodes (26): getFingerprintResults(), getJsonPointerValue(), getManifestAssetReferences(), hashSha256(), isAbsoluteHttpsUrl(), isMediaFile(), listFiles(), main() (+18 more)

### Community 68 - "MotifShelf.tsx"
Cohesion: 0.13
Nodes (13): motifOptions(), MotifShelf(), loadTrail(), useTrail(), Motif, MOTIFS, ofTheDay(), mixStops() (+5 more)

### Community 69 - "manifest.json"
Cohesion: 0.07
Nodes (26): background_color, categories, description, dir, display, display_override, icons, id (+18 more)

### Community 70 - "backupSchemas.ts"
Cohesion: 0.10
Nodes (24): archiveItemSummarySchema, BACKUP_VERSION_V1, backupLanguageSchema, backupSchemaV1, backupSchemaV2, exportPreferences(), forbiddenKey(), getBackupJsonByteLength() (+16 more)

### Community 71 - "App.tsx"
Cohesion: 0.11
Nodes (24): AIArchiveView, renderView(), AudiothekView, BooksView, ExplorerView, ForYouView, HelpView, ImagesHubView (+16 more)

### Community 72 - "🟢 Low Priority (Nice-to-Have)"
Cohesion: 0.08
Nodes (26): 🔴 Critical — None Found, H1: Fetching resilience — partially addressed, H3: WCAG 2.2 AA gap — addressed, H4: API response validation — addressed, H5: `forceConsistentCasingInFileNames` — addressed (`tsconfig.json`), 🟠 High Priority (Next Sprint), L10: Linting strategy — Biome only, L1: Bundle size budget — addressed (+18 more)

### Community 73 - "ResultsHeader.tsx"
Cohesion: 0.16
Nodes (17): July 12 2026 Deep Audit & Phase 0 Fixes (v1.4.0 prep), remove(), OfflineHubBanner(), offlineMessageKey(), ActiveFilter, ActiveFilters(), listFilters(), passFocusOn() (+9 more)

### Community 74 - "ArchiveMetadata"
Cohesion: 0.11
Nodes (19): AddToScriptoriumModalProps, ImageStageProps, clampZoom(), distance(), INITIAL_VIEW, midpoint(), PAN, useImageViewer() (+11 more)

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
Cohesion: 0.16
Nodes (18): findLike(), keyOf(), loadWebVtt(), useSubtitles(), useTextAddress(), languageCode(), describe(), findPart() (+10 more)

### Community 80 - "Architecture"
Cohesion: 0.08
Nodes (23): July 2026 — Production Cache & Thumbnail Fix (v1.3.0), Architecture, Clarify before implementing architectural decisions, Commands, Data Fetching Resilience, i18n System, Internet Archive Explorer — Notes for AI Assistants & Cursor, Key Conventions (+15 more)

### Community 81 - "bookLending.ts"
Cohesion: 0.15
Nodes (20): BookLendingPanelProps, baseBook, baseMetadata, baseBook, baseMetadata, BookLendingInfo, ARCHIVE_DETAILS_BASE, ARCHIVE_LENDING_HELP_URL (+12 more)

### Community 82 - "BooksFilterBar.tsx"
Cohesion: 0.17
Nodes (20): BooksLendingLinks(), BooksFilterBar(), BooksFilterBarProps, BooksSecondaryFilters(), countSecondaryFilters(), isValidBookYear(), LendingCatalogToggle(), MobileFilterToggle() (+12 more)

### Community 83 - "sourceGuide.ts"
Cohesion: 0.17
Nodes (19): SourceGuideProps, SourceRowProps, useSources(), canAppendCustom(), classifyChoice(), MatchBucket, matchChoices(), findCommands() (+11 more)

### Community 84 - "sync-locales.mjs"
Cohesion: 0.14
Nodes (21): assertNoSymlinkPath(), assertNoSymlinkTree(), assertOpenedFileMatchesPath(), isFileExistsError(), isMissingFileError(), isPlainObject(), PROTOTYPE_KEYS, readFileNoFollow() (+13 more)

### Community 85 - "trust.test.tsx"
Cohesion: 0.11
Nodes (19): GOOD, isArchiveUp, RELEASE, RESTRICTED, { stored }, UNWANTED, UPLOAD, COLLECTIONS (+11 more)

### Community 86 - "AIGenerationType"
Cohesion: 0.09
Nodes (21): ImageDetailModal(), generationFn, items, panel(), store, user, answer, state (+13 more)

### Community 87 - "textPlaces.ts"
Cohesion: 0.17
Nodes (18): useReadingMark(), SpokenTextOptions, scrolledFor(), Stretch, caretAt(), coveringBars(), Frame, frameOf() (+10 more)

### Community 88 - "check-lockfile-sbom.mjs"
Cohesion: 0.20
Nodes (17): assertCondition(), getDescribedPackageIds(), getNpmPurls(), isMatchingNpmPurl(), isRecord(), main(), registerSpdxId(), sha256() (+9 more)

### Community 89 - "uploaderAccount.test.tsx"
Cohesion: 0.13
Nodes (13): ReviewCard(), ReviewCardProps, UploaderReviewsTab(), Waiting(), getReviewsByUploader(), asked, client, docs (+5 more)

### Community 90 - "OpenRouterSettings.tsx"
Cohesion: 0.16
Nodes (18): ask(), Catalog(), CatalogStatus(), Filter(), ForgetKey(), KeyField(), KeyForm(), matches() (+10 more)

### Community 91 - "favorites.ts"
Cohesion: 0.12
Nodes (20): FollowButtonProps, addItemsToCollectionAtom, addTagsToItemsAtom, addUploaderFavoriteAtom, BestResultUpdate, conditionsOf(), createCollectionAtom, deleteSavedSearchAtom (+12 more)

### Community 92 - "SavedPage.tsx"
Cohesion: 0.22
Nodes (16): DateShelf(), DateShelfProps, Copy(), CopyProps, SavedPage(), SavedPageProps, useSnapshot(), choicesWithin() (+8 more)

### Community 93 - "offline.spec.ts"
Cohesion: 0.10
Nodes (9): { firstVisitKB }, AREAS, seededStorage, BASE_PATH, buildRelease(), Connection, Host, startHost() (+1 more)

### Community 94 - "Included license and notice texts"
Cohesion: 0.09
Nodes (22): `aria-hidden@1.2.6`, `react-remove-scroll@2.7.2`, `react-style-singleton@2.2.3`, `use-callback-ref@1.3.3`, `use-sidecar@1.1.3`, `@babel/code-frame@7.29.0`, `@babel/helper-string-parser@7.29.7`, `@babel/helper-validator-identifier@7.29.7`, `@babel/template@7.28.6`, `@babel/types@7.29.7`, `@babel/parser@7.29.7`, `cmdk@1.1.1`, `csstype@3.2.3`, `detect-node-es@1.1.0`, `dompurify@3.5.1`, `dompurify@3.5.1` (+14 more)

### Community 95 - "itemFacts.ts"
Cohesion: 0.19
Nodes (17): add(), RightsNote, creditFor(), holderOf(), HOLDERS, rightsOf(), toOneLine(), creativeCommonsPath() (+9 more)

### Community 96 - "errors.ts"
Cohesion: 0.15
Nodes (14): AiError, AiErrorCode, codeFor(), CODES, fetchAnswer(), HttpAnswer, messageOf(), parseBody() (+6 more)

### Community 97 - "mockArchive"
Cohesion: 0.13
Nodes (8): boxOf(), open(), overlap(), track, VIEWPORTS, registration(), mockArchive(), seedStorage()

### Community 98 - "formatter"
Cohesion: 0.11
Nodes (20): formatter, arrowParentheses, attributePosition, bracketSameLine, bracketSpacing, enabled, expand, formatWithErrors (+12 more)

### Community 99 - "BookReaderModal.tsx"
Cohesion: 0.21
Nodes (16): BookPages(), BookReaderModal(), BookReaderModalProps, BookText(), renderText(), hintFor(), Layer(), PicturesSwitch() (+8 more)

### Community 100 - "View"
Cohesion: 0.13
Nodes (16): BackupSettingsProps, PickSettingProps, DataSettingsProps, DeleteSettingsProps, Option, ScriptoriumViewProps, SettingsViewProps, ConfirmationOptions (+8 more)

### Community 101 - "vitest"
Cohesion: 0.13
Nodes (15): explain(), loadGames(), useGameFinder(), vitest, settingsFocusSectionAtom, addToast, confirm, german() (+7 more)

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
Cohesion: 0.19
Nodes (11): DocumentSearchBar(), DocumentSearchBarProps, HighlightedPlainText(), ReadableText(), ReadableTextProps, useSpokenText(), start(), buildHighlightSegments() (+3 more)

### Community 106 - "ProfileCard.tsx"
Cohesion: 0.18
Nodes (16): ProfileCard(), ProfileCardProps, ProfileLink(), CATEGORY_ICONS, ProfileTile(), UploaderCategory, creatorProfile(), plainUploader() (+8 more)

### Community 107 - "updates"
Cohesion: 0.11
Nodes (18): dependency-type, prefix, dependency-name, update-types, day, interval, time, updates (+10 more)

### Community 108 - "ModalManager.tsx"
Cohesion: 0.21
Nodes (16): AddToScriptoriumModal, BookReaderModal, BULK_ITEM_MODALS, CommandPalette, EmulatorModal, ImageDetailModal, ItemDetailModal, MagicOrganizeModal (+8 more)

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

### Community 113 - "queryBuilder.ts"
Cohesion: 0.21
Nodes (11): H2: Unit test coverage — partially addressed, useContributionSample(), useOnlineStatus(), languageClause(), ALL_FINDS, buildArchiveQuery(), buildArchiveSort(), SEARCH_TYPES (+3 more)

### Community 114 - "biome.json"
Cohesion: 0.12
Nodes (16): css, parser, files, includes, indentScriptAndStyle, selfCloseVoidElements, html, formatter (+8 more)

### Community 115 - "README.md"
Cohesion: 0.12
Nodes (11): Deployment coupling, Optional (for solo workflow), Recommended Branch Protection Rules for `main`, Related, Required Settings, Why These Rules, Reporting a Vulnerability, Scope (+3 more)

### Community 116 - "HelpQuestions.tsx"
Cohesion: 0.22
Nodes (14): HelpAnswer(), isEntry(), Marked(), MarkedProps, toBlocks(), AreaButton(), HelpQuestions(), HelpQuestionsProps (+6 more)

### Community 117 - "Deployment Guide — Internet Archive Explorer"
Cohesion: 0.12
Nodes (17): Alternative hosting, Build environment (Actions), CI green but Pages smoke fails, CI pipeline, Deployment Guide — Internet Archive Explorer, Deployment pruning, Environment Variables, GitHub Pages (primary) (+9 more)

### Community 118 - "@playwright/test"
Cohesion: 0.14
Nodes (9): normalizedBasePath, @playwright/test, PAGES, WCAG_AA_TAGS, docs, labels, openSettings(), waitForAppShell() (+1 more)

### Community 119 - "useAudioElement.ts"
Cohesion: 0.23
Nodes (15): attachAudioListeners(), handleDurationChange(), handleEnded(), handleError(), handlePause(), handlePlay(), handleTimeUpdate(), isAbortError() (+7 more)

### Community 120 - "ItemDetailFilesTab.tsx"
Cohesion: 0.25
Nodes (14): Progress(), displayBytes(), Row(), FileRow(), formatFileMeta(), ItemDetailFilesTab(), ItemDetailFilesTabProps, RestrictedFileRow() (+6 more)

### Community 121 - "FilterPanel.tsx"
Cohesion: 0.18
Nodes (10): CommitField(), AVAILABILITY_OPTIONS, KIND_OPTIONS, SORT_OPTIONS, AvailabilityFieldset(), FilterPanel(), optionClass(), toggled() (+2 more)

### Community 122 - "Contributing to Internet Archive Explorer"
Cohesion: 0.12
Nodes (16): Before every commit (full gate), Branch Protection, Bundle Size, Commands, Commit Format, Contributing to Internet Archive Explorer, Cursor Pro+ Setup, If ESLint still appears noisy (+8 more)

### Community 123 - "build-fonts.py"
Cohesion: 0.16
Nodes (5): advance_change(), fontsource(), narrowed(), open_zero(), rename()

### Community 124 - "notices.test.tsx"
Cohesion: 0.21
Nodes (7): BeforeInstallPromptEvent, deferredPromptAtom, installRefusedAtAtom, isAppInstalledAtom, waitingWorkerAtom, Say(), store

### Community 125 - "vite.config.js"
Cohesion: 0.15
Nodes (6): offlineFiles(), folders, release(), CHUNKS, __dirname, __filename

### Community 126 - "createIdbMock"
Cohesion: 0.12
Nodes (4): createIdbMock(), MockRequestOptions, MockTransactionController, StoreRecord

### Community 127 - "HubErrorBoundary"
Cohesion: 0.15
Nodes (10): Backlog — i18n & Toast, July 2026 Deep Audit — BYOK, CI & Resilience, [1.2.0] - 2026-07-12, Added, Changed, Fixed, HubErrorBoundary, ToastBridgeMessage (+2 more)

### Community 128 - "designTokens.test.ts"
Cohesion: 0.17
Nodes (12): AppearanceManager(), adoptNewDefaultColors(), STORAGE_KEYS, accents, contrast(), css, luminance(), themes (+4 more)

### Community 129 - "bug_report.yml"
Cohesion: 0.13
Nodes (14): description, label, placeholder, value, body, attributes, id, type (+6 more)

### Community 130 - "MediaType"
Cohesion: 0.13
Nodes (14): UploadsChoice, AccountUploadsRequest, LastFilters, saveNote, updateRestriction, MediaType, Audio, Collection (+6 more)

### Community 131 - "MyArchiveView.test.tsx"
Cohesion: 0.16
Nodes (12): MyArchiveView(), myArchiveProfileAtom, ada, addToast, docs, found(), grace, open() (+4 more)

### Community 132 - "WebArchiveView.test.tsx"
Cohesion: 0.14
Nodes (6): sharedAddressAtom, startAppHistory(), open(), share(), closest, show()

### Community 133 - "imageUtils.ts"
Cohesion: 0.23
Nodes (10): arrayBufferToBase64(), bestImageUrl(), buildDirectImageCandidates(), CoverAddress, extractArchiveDownloadIdentifier(), findBestImageUrl(), getItemImageUrl(), ImageCorsFetchError (+2 more)

### Community 134 - "textAreas.test.ts"
Cohesion: 0.24
Nodes (14): always, check(), importsOf(), isArea(), lookAt(), missing, Part, partsOf() (+6 more)

### Community 135 - "feature_request.yml"
Cohesion: 0.14
Nodes (13): description, label, value, body, attributes, id, type, validations (+5 more)

### Community 136 - "useReadingVoice.ts"
Cohesion: 0.33
Nodes (11): read(), useLocalVoices(), isLanguage(), keyOf(), useReadingVoice(), languageTag(), localeOf(), localVoices() (+3 more)

### Community 137 - "generate-brand-assets.mjs"
Cohesion: 0.19
Nodes (10): circle(), docsDir, iconsDir, mark(), ON_DARK, ON_LIGHT, root, smallMark() (+2 more)

### Community 138 - "generate-pwa-assets.mjs"
Cohesion: 0.16
Nodes (12): basePath, chunk(), crc32(), __dirname, manifest, manifestOutputPath, manifestTemplatePath, png() (+4 more)

### Community 139 - "FilmOptions.tsx"
Cohesion: 0.24
Nodes (11): Field(), FieldProps, FilmOptions(), FilmOptionsProps, labelOfVersion(), SubtitleField(), Subtitles, useSubtitleLabel() (+3 more)

### Community 140 - "ToastProvider"
Cohesion: 0.17
Nodes (9): ToastProvider(), onClose, show(), renderWithProviders(), show(), show(), show(), show() (+1 more)

### Community 141 - "startFinds.test.tsx"
Cohesion: 0.18
Nodes (8): ExplorerView(), answer(), archive(), FarAway, find(), KINDS, { searchArchive, stored }, show()

### Community 142 - "check-bundle-size.mjs"
Cohesion: 0.15
Nodes (11): applicationAssets, budgetsPath, { chunks: budgets, totalKB: totalBudget }, COL, __dirname, excludedLegalDocuments, report, reportPath (+3 more)

### Community 143 - "session.ts"
Cohesion: 0.23
Nodes (9): credentialRevisionAtom, generation, ProviderId, selectedRoute(), selection(), bindRequest(), resolveRoute(), watchSettings() (+1 more)

### Community 144 - "LibraryView.test.tsx"
Cohesion: 0.15
Nodes (6): libraryItemsAtom, updateLibraryItemNotesAtom, pane(), store, screenSize, store

### Community 145 - "descriptionHtml.ts"
Cohesion: 0.29
Nodes (12): breakLines(), completeLists(), descriptionHtml(), isBlank(), isElement(), isEmpty(), lowerHeadings(), paragraphsOf() (+4 more)

### Community 146 - "ItemFacts.tsx"
Cohesion: 0.35
Nodes (9): CreatorFact(), ExternalFact(), Fact(), ItemFacts(), ItemFactsProps, LanguageFact(), LicenseFact(), resolveSpokenLanguages() (+1 more)

### Community 147 - "ConnectAccount.tsx"
Cohesion: 0.27
Nodes (10): AccountForm(), search(), Confirm(), ConnectAccount(), search(), NothingFound(), NothingProps, Step (+2 more)

### Community 148 - "run"
Cohesion: 0.38
Nodes (12): steps, steps, steps, steps, steps, steps, id, if (+4 more)

### Community 149 - "fileDownload.ts"
Cohesion: 0.26
Nodes (7): runTransfer(), fetchDownload(), getValidatedReader(), ManagedDownloadRequest, offerFile(), readExactBytes(), read()

### Community 150 - "dependencies"
Cohesion: 0.17
Nodes (12): dependencies, cmdk@^1.1.1, dompurify@^3.5.1, jotai@^2.14.0, lucide-react@^1.51.0, react@^19.3.0, react-dom@^19.3.0, @tanstack/react-query@^5.104.1 (+4 more)

### Community 151 - "code-graphs.mjs"
Cohesion: 0.27
Nodes (11): env, git(), INSTALL, reportAge(), root, run(), say(), show() (+3 more)

### Community 152 - "library.test.ts"
Cohesion: 0.20
Nodes (9): changeTags(), deleteCollectionAtom, deleteTagAtom, isAboutTag(), renameTagAtom, book, concert, items (+1 more)

### Community 153 - "languageSwitch.test.tsx"
Cohesion: 0.15
Nodes (4): ResizeObserverStub, Answer, german, start()

### Community 154 - "leavePage.ts"
Cohesion: 0.29
Nodes (8): handleClick(), findOutsideLink(), useLinkTarget(), isLeavingPage(), leavePage(), reloadPage(), Click, isPlainClick()

### Community 155 - "sharedLink.ts"
Cohesion: 0.31
Nodes (8): handleSubmit(), count(), FIELDS, findAddress(), Share, takeShare(), withoutSentence(), toWebAddress()

### Community 156 - "useDocumentText.ts"
Cohesion: 0.31
Nodes (9): beginAbortableRequest(), clearLocalRestriction(), DocumentTextState, initialTextState(), isLockedArchiveError(), toErrorState(), toLoadingState(), toSuccessState() (+1 more)

### Community 157 - "publicDomainDay.test.tsx"
Cohesion: 0.22
Nodes (6): show(), Facts, FREED_WORKS, FreedWork, NOT_HERE, PUBLIC_DOMAIN_SOURCES

### Community 158 - "dialogs.spec.ts"
Cohesion: 0.22
Nodes (5): DIALOGS, openBulkAction(), openLibraryList(), VIEWPORTS, findUnreachable()

### Community 159 - "archiveFixtures.ts"
Cohesion: 0.22
Nodes (7): start(), fulfillArchive(), json(), libraryItem(), LONG_DESCRIPTION, LONG_TITLE, MEDIATYPES

### Community 160 - "HelpView.test.tsx"
Cohesion: 0.24
Nodes (9): isOpen(), question(), questions, read(), readTexts(), store, Texts, translate() (+1 more)

### Community 161 - "StorytellerView.test.tsx"
Cohesion: 0.24
Nodes (8): choose(), field(), generate, press(), saved(), show(), showWithLibrary(), type()

### Community 162 - "Design"
Cohesion: 0.20
Nodes (9): Colors, Covers, Design, Icons, Name, Not allowed, Steps, Type (+1 more)

### Community 163 - "with"
Cohesion: 0.20
Nodes (10): with, cache, if-no-files-found, include-hidden-files, name, node-version, overwrite, path (+2 more)

### Community 164 - "Internet Archive Explorer"
Cohesion: 0.20
Nodes (10): Architecture, Contributing and project information, Get started, GitHub Pages deployment, Internet Archive Explorer, Optional integrations, Privacy and security, PWA, accessibility, and offline use (+2 more)

### Community 165 - "zod"
Cohesion: 0.36
Nodes (8): zod, CLOSING, findEnd(), findJsonValues(), parseJsonAnswer(), stripReasoning(), tryParse(), tags

### Community 166 - "requestQueue.ts"
Cohesion: 0.27
Nodes (4): archiveOrgQueue, HostRequestQueue, QueueItem, resetArchiveOrgQueueForTests()

### Community 167 - "tagInsights.ts"
Cohesion: 0.39
Nodes (8): TagRowProps, add(), bare(), countTags(), mostFrequent(), sameTags(), TagInsight, tagInsights()

### Community 168 - "RichTextEditor.tsx"
Cohesion: 0.36
Nodes (6): RichTextEditor(), handleCommand(), RichTextEditorProps, ToolbarButton(), SANITIZE_OPTIONS, sanitizeHtml()

### Community 169 - "GeminiModelSelector"
Cohesion: 0.33
Nodes (8): GeminiModelSelector(), applyModel(), pick(), applyCustom(), ariaProps, chooseCustom(), field(), Harness()

### Community 170 - "jobs"
Cohesion: 0.22
Nodes (9): name, runs-on, timeout-minutes, jobs, build-bundle, unit, name, runs-on (+1 more)

### Community 171 - "env"
Cohesion: 0.22
Nodes (9): ANALYZE, ARTIFACT_DIGEST, CI, PLAYWRIGHT_BASE_PATH, RUN_ATTEMPT, SOURCE_SHA, VITE_BASE_PATH, VITE_GOOGLE_CLIENT_ID (+1 more)

### Community 172 - "CommandPalette.test.tsx"
Cohesion: 0.22
Nodes (5): languageAtom, { addToast, texts }, onClose, open(), store

### Community 173 - "tailwind.config.js"
Cohesion: 0.25
Nodes (7): tailwindcss@^3.4.19, @tailwindcss/typography@^0.5.19, tailwindcss, @tailwindcss/typography, scale(), SHADES, token()

### Community 174 - "Header.test.tsx"
Cohesion: 0.29
Nodes (5): isApple, PALETTE_SHORTCUT, useCommandPaletteShortcut(), isModalOpenAtom, withStore()

### Community 175 - "serviceWorkerRegister.test.ts"
Cohesion: 0.29
Nodes (3): Message, openPage(), ScriptElement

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

### Community 182 - "storyteller.ts"
Cohesion: 0.33
Nodes (6): STORAGE_KEYS, Story, storyAtom, storyDraftAtom, storyFindsAtom, StoryFind

### Community 183 - "Third-Party Notices"
Cohesion: 0.29
Nodes (6): Anybody, Atkinson Hyperlegible Next, Bundled fonts, Icons, Production dependency inventory, Third-Party Notices

### Community 184 - "scrollPlaces.ts"
Cohesion: 0.38
Nodes (5): places, restoreScrollPlace(), move(), stop(), USER_ACTIONS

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

### Community 189 - "on"
Cohesion: 0.33
Nodes (6): on, pull_request, push, workflow_dispatch, branches, branches

### Community 190 - "withTexts.ts"
Cohesion: 0.47
Nodes (4): loadAreaTexts(), part, Area, loadTexts()

### Community 191 - "brandLogo.test.tsx"
Cohesion: 0.40
Nodes (4): colorOf(), COLORS, SHAPE_ATTRIBUTES, shapesOf()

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

### Community 202 - "useImageKeys.ts"
Cohesion: 0.60
Nodes (4): actionFor(), belongsElsewhere(), useImageKeys(), ImageKeyTarget

### Community 203 - "getInitialActiveView"
Cohesion: 0.67
Nodes (4): Post-Unreleased — May 2026 CI-Green Wrap-up, getDefaultView(), getInitialActiveView(), isValidView()

### Community 204 - "[1.1.0] - 2026-07-12"
Cohesion: 0.50
Nodes (4): [1.1.0] - 2026-07-12, Added, Changed, Fixed

### Community 205 - "[1.3.0] - 2026-07-12"
Cohesion: 0.50
Nodes (4): [1.3.0] - 2026-07-12, Added, Changed, Fixed

### Community 206 - "[1.3.14] - 2026-10-03"
Cohesion: 0.50
Nodes (3): [1.3.14] - 2026-10-03, Added, Changed

### Community 209 - "[1.0.0] - 2026-04-14"
Cohesion: 0.67
Nodes (3): [1.0.0] - 2026-04-14, Added, Security

### Community 210 - "Changed"
Cohesion: 0.67
Nodes (3): [1.3.2] - 2026-10-02, Added, Changed

### Community 211 - "pnpm"
Cohesion: 0.67
Nodes (3): ignoreCves, pnpm, auditConfig

## Knowledge Gaps
- **20 isolated node(s):** `Summary`, `Entities`, `ImageAnalysis`, `DailyInsight`, `Story` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1727 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `useLanguage` to `react`, `jotai`, `LibraryItemList.tsx`, `ContentCarousel.tsx`, `store/index.ts`, `SettingsView.tsx`, `EmptyState`, `@tanstack/react-query`, `Icon`, `store/progress.ts`, `AIInsightPanel.tsx`, `types_mediatype`, `ExplorerView.tsx`, `store/app.ts`, `archiveService.ts`, `lucide-react`, `ImageDetailModal.tsx`, `useStartFinds.ts`, `RecRoomView.tsx`, `index.tsx`, `AGENTS.md — Internet Archive Explorer`, `ItemDetailLayout.tsx`, `Spinner`, `gamePanel.test.tsx`, `shelves.test.tsx`, `ChoiceField.tsx`, `interests.ts`, `signIn.ts`, `UploaderHubView.tsx`, `EmulatorModal.tsx`, `similarFinds.ts`, `Development Guidelines`, `AddToScriptoriumModal.tsx`, `DownloadManager.tsx`, `types.ts`, `PlaylistPanel.tsx`, `safeStorage.ts`, `aiArchive.ts`, `uploaderPages.test.tsx`, `useGeminiAuth.ts`, `useUploaderStats.ts`, `itemLanguages.ts`, `connection.ts`, `MotifShelf.tsx`, `App.tsx`, `ResultsHeader.tsx`, `ArchiveMetadata`, `Architecture`, `bookLending.ts`, `BooksFilterBar.tsx`, `sourceGuide.ts`, `uploaderAccount.test.tsx`, `OpenRouterSettings.tsx`, `favorites.ts`, `SavedPage.tsx`, `BookReaderModal.tsx`, `vitest`, `ReadableText.tsx`, `ProfileCard.tsx`, `Audit Report — Internet Archive Explorer`, `HelpQuestions.tsx`, `ItemDetailFilesTab.tsx`, `FilterPanel.tsx`, `MyArchiveView.test.tsx`, `useReadingVoice.ts`, `FilmOptions.tsx`, `ItemFacts.tsx`, `ConnectAccount.tsx`, `RichTextEditor.tsx`, `GeminiModelSelector`, `getInitialActiveView`?**
  _High betweenness centrality (0.132) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `useLanguage()` (e.g. with `UI/UX` and `Post-Unreleased — May 2026 CI-Green Wrap-up`) actually correct?**
  _`useLanguage()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Summary`, `Entities`, `ImageAnalysis` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.060246360582306833 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `jotai`, `LibraryItemList.tsx`, `ContentCarousel.tsx`, `store/index.ts`, `SettingsView.tsx`, `EmptyState`, `@tanstack/react-query`, `Icon`, `store/progress.ts`, `AIInsightPanel.tsx`, `types_mediatype`, `ExplorerView.tsx`, `store/app.ts`, `useLanguage`, `lucide-react`, `ImageDetailModal.tsx`, `useStartFinds.ts`, `RecRoomView.tsx`, `readAloud.test.tsx`, `index.tsx`, `ItemDetailLayout.tsx`, `package.json`, `Spinner`, `gamePanel.test.tsx`, `shelves.test.tsx`, `ChoiceField.tsx`, `interests.ts`, `UploaderHubView.tsx`, `EmulatorModal.tsx`, `similarFinds.ts`, `AddToScriptoriumModal.tsx`, `useMediaSession.ts`, `DownloadManager.tsx`, `types.ts`, `useDetailPlayback.ts`, `PlaylistPanel.tsx`, `safeStorage.ts`, `uploaderPages.test.tsx`, `useGeminiAuth.ts`, `useUploaderStats.ts`, `MotifShelf.tsx`, `App.tsx`, `ResultsHeader.tsx`, `ArchiveMetadata`, `subtitles.ts`, `bookLending.ts`, `BooksFilterBar.tsx`, `sourceGuide.ts`, `trust.test.tsx`, `textPlaces.ts`, `uploaderAccount.test.tsx`, `OpenRouterSettings.tsx`, `favorites.ts`, `SavedPage.tsx`, `BookReaderModal.tsx`, `vitest`, `ReadableText.tsx`, `ProfileCard.tsx`, `ModalManager.tsx`, `queryBuilder.ts`, `HelpQuestions.tsx`, `useAudioElement.ts`, `ItemDetailFilesTab.tsx`, `FilterPanel.tsx`, `notices.test.tsx`, `useReadingVoice.ts`, `FilmOptions.tsx`, `startFinds.test.tsx`, `ItemFacts.tsx`, `ConnectAccount.tsx`, `dependencies`, `languageSwitch.test.tsx`, `leavePage.ts`, `useDocumentText.ts`, `RichTextEditor.tsx`, `GeminiModelSelector`, `Header.test.tsx`, `useImageKeys.ts`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `jotai` be split into smaller, more focused modules?**
  _Cohesion score 0.05143570536828964 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `jotai`, `ContentCarousel.tsx`, `store/index.ts`, `@tanstack/react-query`, `store/progress.ts`, `AIInsightPanel.tsx`, `types_mediatype`, `store/app.ts`, `useLanguage`, `archiveService.ts`, `lucide-react`, `ref_node_fs`, `useStartFinds.ts`, `RecRoomView.tsx`, `readAloud.test.tsx`, `index.tsx`, `serviceWorker.ts`, `ItemDetailLayout.tsx`, `package.json`, `Spinner`, `gamePanel.test.tsx`, `aiService.ts`, `shelves.test.tsx`, `ChoiceField.tsx`, `interests.ts`, `signIn.ts`, `mediaUtils.ts`, `UploaderHubView.tsx`, `similarFinds.ts`, `AddToScriptoriumModal.tsx`, `archiveSchemas.ts`, `useMediaSession.ts`, `DownloadManager.tsx`, `types.ts`, `dataService.ts`, `PlaylistPanel.tsx`, `safeStorage.ts`, `cacheService.ts`, `i18n.ts`, `aiArchive.ts`, `uploaderPages.test.tsx`, `useGeminiAuth.ts`, `useUploaderStats.ts`, `itemLanguages.ts`, `check-asset-provenance.mjs`, `MotifShelf.tsx`, `backupSchemas.ts`, `ResultsHeader.tsx`, `ArchiveMetadata`, `affected-tests.mjs`, `subtitles.ts`, `bookLending.ts`, `BooksFilterBar.tsx`, `sync-locales.mjs`, `trust.test.tsx`, `AIGenerationType`, `textPlaces.ts`, `check-lockfile-sbom.mjs`, `uploaderAccount.test.tsx`, `SavedPage.tsx`, `itemFacts.ts`, `errors.ts`, `ReadableText.tsx`, `catalog.ts`, `geminiApiKeyStorage.ts`, `queryBuilder.ts`, `notices.test.tsx`, `vite.config.js`, `createIdbMock`, `HubErrorBoundary`, `designTokens.test.ts`, `MediaType`, `MyArchiveView.test.tsx`, `WebArchiveView.test.tsx`, `imageUtils.ts`, `textAreas.test.ts`, `ToastProvider`, `startFinds.test.tsx`, `LibraryView.test.tsx`, `fileDownload.ts`, `library.test.ts`, `languageSwitch.test.tsx`, `sharedLink.ts`, `publicDomainDay.test.tsx`, `HelpView.test.tsx`, `StorytellerView.test.tsx`, `zod`, `requestQueue.ts`, `RichTextEditor.tsx`, `GeminiModelSelector`, `CommandPalette.test.tsx`, `Header.test.tsx`, `serviceWorkerRegister.test.ts`, `withTexts.ts`, `brandLogo.test.tsx`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._