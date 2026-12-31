import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  authorization,
  connect,
  connectFromOpenRouterReturn,
  connectionAtom,
  disconnect,
} from '@/services/ai/openrouter/connection';
import { prepareOpenRouterSignIn } from '@/services/ai/openrouter/signIn';
import { generateStory } from '@/services/aiService';
import { exportAllData, importData } from '@/services/dataService';
import { clearGeminiApiKey, setGeminiApiKey } from '@/services/geminiApiKeyStorage';
import { STORAGE_KEY as AI_ARCHIVE_KEY } from '@/store/aiArchive';
import { STORAGE_KEYS as FAVORITES_KEYS } from '@/store/favorites';
import { STORAGE_KEYS as I18N_KEYS } from '@/store/i18n';
import * as persistStorage from '@/store/persistStorage';
import { STORAGE_KEY as PROGRESS_KEY } from '@/store/progress';
import { STORAGE_KEY as READING_PLACES_KEY } from '@/store/readingPlaces';
import { STORAGE_KEY as SCRIPTORIUM_KEY } from '@/store/scriptorium';
import { STORAGE_KEYS as SEARCH_KEYS } from '@/store/search';
import { defaultSettings, STORAGE_KEYS as SETTINGS_KEYS, settingsAtom } from '@/store/settings';
import { STORAGE_KEYS as STORY_KEYS } from '@/store/storyteller';
import { MediaType } from '@/types';
import { BACKUP_VERSION_V2 } from '@/types/backupSchemas';
import { toStoryFind } from '@/utils/storyFinds';

const sampleLibraryItem = {
  identifier: 'good-item',
  title: 'Title',
  publicdate: '2020-01-01',
  mediatype: MediaType.Texts,
  notes: '',
  tags: [],
  addedAt: 1,
  collections: [],
};

describe('dataService import/export', () => {
  beforeEach(() => {
    localStorage.clear();
    persistStorage.resetPersistStorageForTests();
  });

  it('round-trips managed storage keys', () => {
    localStorage.setItem(SETTINGS_KEYS.settings, JSON.stringify({ resultsPerPage: 12 }));
    localStorage.setItem(
      FAVORITES_KEYS.libraryItems,
      JSON.stringify({ [sampleLibraryItem.identifier]: sampleLibraryItem }),
    );
    localStorage.setItem(FAVORITES_KEYS.uploaderFavorites, JSON.stringify(['uploader-1']));
    localStorage.setItem(FAVORITES_KEYS.userCollections, JSON.stringify([]));
    localStorage.setItem(SCRIPTORIUM_KEY, JSON.stringify([]));
    localStorage.setItem(SEARCH_KEYS.searchHistory, JSON.stringify(['library']));
    localStorage.setItem(AI_ARCHIVE_KEY, JSON.stringify([]));
    localStorage.setItem(I18N_KEYS.language, JSON.stringify('de'));

    const exported = exportAllData();
    localStorage.clear();

    importData(exported);

    expect(JSON.parse(localStorage.getItem(SETTINGS_KEYS.settings) || '{}')).toEqual({
      resultsPerPage: 12,
    });
    expect(
      Object.keys(JSON.parse(persistStorage.readPersistedRaw(FAVORITES_KEYS.libraryItems) || '{}')),
    ).toEqual(['good-item']);
    expect(JSON.parse(persistStorage.readPersistedRaw(I18N_KEYS.language) || 'null')).toBe('de');
  });

  it('keeps the draft and the story of the Storyteller', () => {
    const finds = [
      { identifier: 'one', title: 'One', publicdate: '2004-01-01', mediatype: 'movies' },
    ];
    const story = {
      draft: 'A lighthouse',
      text: 'It was dark.\n\nThen it was not.',
      language: 'en',
      finds,
    };
    localStorage.setItem(STORY_KEYS.finds, JSON.stringify(finds));
    localStorage.setItem(STORY_KEYS.draft, JSON.stringify('Another idea'));
    localStorage.setItem(STORY_KEYS.story, JSON.stringify(story));
    const exported = exportAllData();
    localStorage.clear();
    importData(exported);
    expect(JSON.parse(localStorage.getItem(STORY_KEYS.draft) ?? '')).toBe('Another idea');
    expect(JSON.parse(localStorage.getItem(STORY_KEYS.story) ?? '')).toEqual(story);
    expect(JSON.parse(localStorage.getItem(STORY_KEYS.finds) ?? '')).toEqual(finds);
  });

  it('keeps the places in films and in texts that were read aloud', () => {
    const film = { identifier: 'film', file: 'a.mp4', position: 90, length: 600, usedAt: 5 };
    const stored = {
      [PROGRESS_KEY]: [{ ...film, isFinished: false }],
      [READING_PLACES_KEY]: [{ text: 'book', version: 'a-1', paragraph: 12, usedAt: 7 }],
    };
    for (const [key, list] of Object.entries(stored)) {
      localStorage.setItem(key, JSON.stringify([...list, { damaged: true }]));
    }
    const exported = exportAllData();
    localStorage.clear();
    importData(exported);
    for (const [key, list] of Object.entries(stored)) {
      expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual(list);
    }
  });

  it('keeps searches of the library and the time of a note', () => {
    const searches = [
      {
        id: '1',
        name: 'Moon',
        shelf: { type: 'tag', tag: 'space' },
        text: 'moon',
        language: 'eng',
      },
      { id: '2', name: 'Films', shelf: { type: 'mediaType', mediaType: 'movies' }, text: '' },
    ];
    localStorage.setItem(FAVORITES_KEYS.savedSearches, JSON.stringify(searches));
    localStorage.setItem(
      FAVORITES_KEYS.libraryItems,
      JSON.stringify({ 'good-item': { ...sampleLibraryItem, notes: 'Hum', notedAt: 7 } }),
    );
    const exported = exportAllData();
    localStorage.clear();
    importData(exported);
    const read = (key: string) => JSON.parse(persistStorage.readPersistedRaw(key) ?? 'null');
    expect(read(FAVORITES_KEYS.savedSearches)).toEqual(searches);
    expect(read(FAVORITES_KEYS.libraryItems)['good-item']).toMatchObject({ notedAt: 7 });
  });

  it('can be read however many searches and collections there are', () => {
    const many = <Entry>(make: (id: string) => Entry) =>
      Array.from({ length: 501 }, (_, index) => make(String(index)));
    const searches = many((id) => ({ id, name: id, shelf: { type: 'all' }, text: id }));
    const collections = many((id) => ({ id, name: id, itemIdentifiers: [] }));
    localStorage.setItem(FAVORITES_KEYS.savedSearches, JSON.stringify(searches));
    localStorage.setItem(FAVORITES_KEYS.userCollections, JSON.stringify(collections));
    const exported = exportAllData();
    localStorage.clear();
    importData(exported);
    const read = (key: string) => JSON.parse(persistStorage.readPersistedRaw(key) ?? 'null');
    expect(read(FAVORITES_KEYS.savedSearches)).toEqual(searches);
    expect(read(FAVORITES_KEYS.userCollections)).toEqual(collections);
  });

  it('is not spoiled by a long name or by one search that does not fit', () => {
    const search = { id: '1', name: 'Moon', shelf: { type: 'all' }, text: 'moon' };
    const tooLong = 'x'.repeat(600);
    localStorage.setItem(
      FAVORITES_KEYS.savedSearches,
      JSON.stringify([search, { ...search, id: '2', text: tooLong }, { ...search, name: tooLong }]),
    );
    localStorage.setItem(
      FAVORITES_KEYS.userCollections,
      JSON.stringify([{ id: 'c', name: tooLong, itemIdentifiers: [] }]),
    );
    localStorage.setItem(
      FAVORITES_KEYS.libraryItems,
      JSON.stringify({
        'good-item': { ...sampleLibraryItem, tags: ['sea', tooLong, `${tooLong}y`] },
      }),
    );
    const exported = exportAllData();
    localStorage.clear();
    importData(exported);
    const read = (key: string) => JSON.parse(persistStorage.readPersistedRaw(key) ?? 'null');
    const name = 'x'.repeat(512);
    expect(read(FAVORITES_KEYS.savedSearches)).toEqual([search, { ...search, name }]);
    expect(read(FAVORITES_KEYS.userCollections)).toMatchObject([{ id: 'c', name }]);
    expect(read(FAVORITES_KEYS.libraryItems)['good-item'].tags).toEqual(['sea', 'x'.repeat(128)]);
  });

  it('keeps the other finds for a story if one is damaged, and the rest of the backup too', () => {
    const good = { identifier: 'one', title: 'One', publicdate: '', mediatype: 'movies' };
    const longest = toStoryFind({
      ...good,
      identifier: 'long',
      title: 'x'.repeat(2001),
      mediatype: MediaType.Movies,
    });
    localStorage.setItem(STORY_KEYS.finds, JSON.stringify([{ title: 'No name' }, longest, good]));
    const exported = exportAllData();
    localStorage.clear();
    importData(exported);
    const restored = JSON.parse(localStorage.getItem(STORY_KEYS.finds) ?? '[]');
    expect(restored.map((find: { identifier: string }) => find.identifier)).toEqual([
      'long',
      'one',
    ]);
    const broken = { ...JSON.parse(exported), storyFinds: 'nonsense', storyDraft: 'An idea' };
    importData(JSON.stringify(broken));
    expect(JSON.parse(localStorage.getItem(STORY_KEYS.draft) ?? '')).toBe('An idea');
  });

  it('exports the rest when a stored story is damaged', () => {
    localStorage.setItem(STORY_KEYS.draft, 'not json');
    localStorage.setItem(STORY_KEYS.story, JSON.stringify({ text: 7 }));
    localStorage.setItem(SEARCH_KEYS.searchHistory, JSON.stringify(['library']));
    const exported = JSON.parse(exportAllData());
    expect(exported).toMatchObject({ searchHistory: ['library'] });
    expect(exported).not.toHaveProperty('storyDraft');
    expect(exported).not.toHaveProperty('story');
  });

  it('round-trips system language preference and migrates legacy unquoted language values', () => {
    localStorage.setItem(I18N_KEYS.language, JSON.stringify('system'));
    const exportedSystem = exportAllData();
    expect(JSON.parse(exportedSystem).language).toBe('system');
    localStorage.clear();
    importData(exportedSystem);
    expect(persistStorage.readPersistedRaw(I18N_KEYS.language)).toBe('"system"');

    localStorage.setItem(I18N_KEYS.language, 'de');
    const exportedLegacy = exportAllData();
    expect(JSON.parse(exportedLegacy).language).toBe('de');
    localStorage.clear();
    importData(exportedLegacy);
    expect(persistStorage.readPersistedRaw(I18N_KEYS.language)).toBe('"de"');
  });

  it('rejects prototype-pollution identifiers before writing', () => {
    const payload = {
      version: BACKUP_VERSION_V2,
      libraryItems: [
        {
          ...sampleLibraryItem,
          identifier: '__proto__',
        },
      ],
    };

    expect(() => importData(JSON.stringify(payload))).toThrow(/validation/i);
    expect(persistStorage.readPersistedRaw(FAVORITES_KEYS.libraryItems)).toBeNull();
  });

  it('rolls back on mid-commit failure', () => {
    persistStorage.writePersistedRaw(
      FAVORITES_KEYS.libraryItems,
      JSON.stringify({ keep: { ...sampleLibraryItem, identifier: 'keep' } }),
    );

    const writeImpl = persistStorage.writePersistedRaw.bind(persistStorage);
    const commitSpy = vi
      .spyOn(persistStorage, 'writePersistedRaw')
      .mockImplementation((key: string, raw: string | null) => {
        if (key === SCRIPTORIUM_KEY) {
          throw new Error('QuotaExceededError');
        }
        writeImpl(key, raw);
      });

    try {
      const payload = {
        version: BACKUP_VERSION_V2,
        scriptoriumWorksets: [{ id: 'w1', name: 'Workset', documents: [] }],
      };
      expect(() => importData(JSON.stringify(payload))).toThrow(/QuotaExceededError/);
      expect(
        JSON.parse(persistStorage.readPersistedRaw(FAVORITES_KEYS.libraryItems) || '{}'),
      ).toHaveProperty('keep');
    } finally {
      commitSpy.mockRestore();
    }
  });
});

it('does not export private or invalid preferences and preserves valid choices', () => {
  persistStorage.writePersistedRaw(
    SETTINGS_KEYS.settings,
    JSON.stringify({
      resultsPerPage: 0,
      endpoint: 'https://example.invalid',
      apiKey: 'private',
      openRouterModel: '~lab/latest:free',
    }),
  );
  expect(JSON.parse(exportAllData()).settings).toEqual({ openRouterModel: '~lab/latest:free' });
});
it('resets consent even when restoring a library alone', () => {
  persistStorage.writePersistedRaw(
    SETTINGS_KEYS.settings,
    JSON.stringify({ resultsPerPage: 12, autoRunEntityExtraction: true }),
  );
  importData(JSON.stringify({ version: 2, libraryItems: [] }));
  expect(JSON.parse(persistStorage.readPersistedRaw(SETTINGS_KEYS.settings) || '{}')).toEqual({
    resultsPerPage: 12,
    autoRunEntityExtraction: false,
  });
});

it('restores a library with AI disabled if existing preference JSON is unreadable', () => {
  persistStorage.writePersistedRaw(SETTINGS_KEYS.settings, '{');
  importData(JSON.stringify({ version: 2, libraryItems: [sampleLibraryItem] }));
  expect(JSON.parse(persistStorage.readPersistedRaw(SETTINGS_KEYS.settings) || '{}')).toMatchObject(
    { autoRunEntityExtraction: false, enableAiFeatures: false },
  );
  expect(persistStorage.readPersistedRaw(FAVORITES_KEYS.libraryItems)).toContain('good-item');
});

describe('dataService AI session isolation on backup restore', () => {
  const store = getDefaultStore();
  const modelId = 'studio/Test:free';
  const modelEntry = {
    id: modelId,
    name: 'Free',
    pricing: { prompt: '0', completion: '0' },
    architecture: { input_modalities: ['text'], output_modalities: ['text'] },
    context_length: 32000,
    supported_parameters: ['max_tokens'],
  };
  const validKey = () => 'sk-or-v1-' + '1'.repeat(64);
  const jsonResponse = (body: unknown) => new Response(JSON.stringify(body));
  const validBackup = () => JSON.stringify({ version: BACKUP_VERSION_V2, libraryItems: [] });
  const ATTEMPT_KEY = 'iae-openrouter-sign-in';

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    persistStorage.resetPersistStorageForTests();
    disconnect();
    store.set(settingsAtom, {
      ...defaultSettings,
      enableAiFeatures: true,
      aiProvider: 'openrouter',
      openRouterModel: modelId,
    });
  });

  afterEach(() => {
    disconnect();
    clearGeminiApiKey();
    store.set(settingsAtom, defaultSettings);
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('aborts an in-flight AI generation when a valid backup is restored', async () => {
    let resolveChat!: (value: Response) => void;
    const send = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ data: { usage: 0, limit: null } }))
      .mockResolvedValueOnce(jsonResponse({ data: [modelEntry] }))
      .mockReturnValueOnce(
        new Promise<Response>((resolve) => {
          resolveChat = resolve;
        }),
      );
    vi.stubGlobal('fetch', send);

    await connect(validKey(), new AbortController().signal);
    const onReply = vi.fn();
    const pending = generateStory('archive text', 'en', onReply);
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(3));

    importData(validBackup());
    resolveChat(
      jsonResponse({
        model: modelId,
        usage: { cost: 0 },
        choices: [{ finish_reason: 'stop', message: { content: 'Stale story' } }],
      }),
    );

    await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
    expect(onReply).not.toHaveBeenCalled();
    expect(store.get(connectionAtom)).toBeNull();
    expect(() => authorization()).toThrow();
  });

  it('aborts an in-flight OpenRouter key verification when a valid backup is restored', async () => {
    let resolveVerify!: (value: Response) => void;
    const send = vi.fn<typeof fetch>().mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveVerify = resolve;
      }),
    );
    vi.stubGlobal('fetch', send);

    const pending = connect(validKey(), new AbortController().signal);
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));

    importData(validBackup());
    resolveVerify(jsonResponse({ data: { usage: 0, limit: null } }));

    await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
    expect(store.get(connectionAtom)).toBeNull();
    expect(() => authorization()).toThrow();
  });

  it('aborts an in-flight OpenRouter sign-in exchange when a valid backup is restored', async () => {
    let resolveExchange!: (value: Response) => void;
    vi.stubGlobal('navigator', {
      locks: { request: (_name: string, _opts: unknown, cb: () => void) => cb() },
    });
    const send = vi.fn<typeof fetch>().mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveExchange = resolve;
      }),
    );
    vi.stubGlobal('fetch', send);

    const pending = connectFromOpenRouterReturn(
      {
        kind: 'exchange',
        code: 'auth-code-1',
        verifier: 'v'.repeat(43),
        state: 'iae-openrouter-' + 's'.repeat(43),
        startedAt: Date.now(),
      },
      new AbortController().signal,
    );
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));

    importData(validBackup());
    resolveExchange(jsonResponse({ key: validKey() }));

    await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
    expect(store.get(connectionAtom)).toBeNull();
    expect(() => authorization()).toThrow();
  });

  it('blocks new AI requests before reload when a restored backup disables AI', async () => {
    setGeminiApiKey('AIza' + 'x'.repeat(35));
    store.set(settingsAtom, {
      ...defaultSettings,
      enableAiFeatures: true,
      aiProvider: 'gemini',
    });
    const send = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', send);

    importData(
      JSON.stringify({
        version: BACKUP_VERSION_V2,
        settings: { ...defaultSettings, enableAiFeatures: false },
      }),
    );

    await expect(generateStory('archive text', 'en')).rejects.toMatchObject({ code: 'DISABLED' });
    expect(send).not.toHaveBeenCalled();
  });

  it('clears an active OpenRouter connection and pending PKCE attempt on valid restore', async () => {
    vi.stubGlobal('isSecureContext', true);
    vi.stubGlobal('navigator', { locks: { request: vi.fn() } });
    const send = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ data: { usage: 0, limit: null } }));
    vi.stubGlobal('fetch', send);

    await connect(validKey(), new AbortController().signal);
    await prepareOpenRouterSignIn(new AbortController().signal);
    expect(store.get(connectionAtom)).not.toBeNull();
    expect(sessionStorage.getItem(ATTEMPT_KEY)).not.toBeNull();

    importData(validBackup());

    expect(store.get(connectionAtom)).toBeNull();
    expect(() => authorization()).toThrow();
    expect(sessionStorage.getItem(ATTEMPT_KEY)).toBeNull();
  });

  it('preserves active connection and pending PKCE attempt when an invalid backup is rejected', async () => {
    vi.stubGlobal('isSecureContext', true);
    vi.stubGlobal('navigator', { locks: { request: vi.fn() } });
    const send = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ data: { usage: 0, limit: null } }));
    vi.stubGlobal('fetch', send);

    await connect(validKey(), new AbortController().signal);
    await prepareOpenRouterSignIn(new AbortController().signal);
    const activeConnection = store.get(connectionAtom);
    const pendingAttempt = sessionStorage.getItem(ATTEMPT_KEY);

    expect(() => importData('{"version":2,"libraryItems":"bad"}')).toThrow(/validation/i);

    expect(store.get(connectionAtom)).toEqual(activeConnection);
    expect(sessionStorage.getItem(ATTEMPT_KEY)).toBe(pendingAttempt);
    expect(() => authorization()).not.toThrow();
  });

  it('preserves active connection and pending PKCE attempt when commit rolls back on quota error', async () => {
    vi.stubGlobal('isSecureContext', true);
    vi.stubGlobal('navigator', { locks: { request: vi.fn() } });
    const send = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ data: { usage: 0, limit: null } }));
    vi.stubGlobal('fetch', send);

    await connect(validKey(), new AbortController().signal);
    await prepareOpenRouterSignIn(new AbortController().signal);
    const activeConnection = store.get(connectionAtom);
    const pendingAttempt = sessionStorage.getItem(ATTEMPT_KEY);

    const writeImpl = persistStorage.writePersistedRaw.bind(persistStorage);
    const spy = vi
      .spyOn(persistStorage, 'writePersistedRaw')
      .mockImplementation((key: string, raw: string | null) => {
        if (key === SCRIPTORIUM_KEY) throw new Error('QuotaExceededError');
        writeImpl(key, raw);
      });

    try {
      expect(() =>
        importData(
          JSON.stringify({
            version: BACKUP_VERSION_V2,
            scriptoriumWorksets: [{ id: 'w1', name: 'Workset', documents: [] }],
          }),
        ),
      ).toThrow(/QuotaExceededError/);
      expect(store.get(connectionAtom)).toEqual(activeConnection);
      expect(sessionStorage.getItem(ATTEMPT_KEY)).toBe(pendingAttempt);
      expect(() => authorization()).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });
});
