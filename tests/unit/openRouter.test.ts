import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { connect, disconnect } from '@/services/ai/openrouter/connection';
import {
  analyzeImage,
  answerFromText,
  askAboutImage,
  extractEntities,
  findLibraryConnections,
  generateDailyHistoricalEvent,
  generateFilmDoubleFeatureConcept,
  generateMuseumExhibitConcept,
  generateRadioShowConcept,
  generateRetroGamingNote,
  generateStory,
  getSummary,
  organizeLibraryItems,
  recommendGames,
} from '@/services/aiService';
import { defaultSettings, settingsAtom } from '@/store/settings';

const id = 'studio/Test:free';
const model = {
  id,
  name: 'Free',
  pricing: { prompt: '0', completion: '0' },
  architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] },
  context_length: 32000,
  supported_parameters: ['max_tokens', 'structured_outputs'],
};
const key = () => 'sk-or-v1-' + '0'.repeat(64);
const reply = (content: string) => ({
  model: id,
  usage: { cost: 0 },
  choices: [{ finish_reason: 'stop', message: { content } }],
});
const response = (body: unknown) => new Response(JSON.stringify(body));
const store = getDefaultStore();
const send = vi.fn<typeof fetch>();
const chat = (body: unknown, entry: unknown = model) => {
  send.mockResolvedValueOnce(response({ data: [entry] })).mockResolvedValueOnce(response(body));
};

beforeEach(async () => {
  store.set(settingsAtom, { ...defaultSettings, aiProvider: 'openrouter', openRouterModel: id });
  vi.stubGlobal('fetch', send);
  send.mockReset().mockResolvedValueOnce(response({ data: { usage: 0, limit: null } }));
  await connect(key(), new AbortController().signal);
});
afterEach(() => {
  disconnect();
  store.set(settingsAtom, defaultSettings);
  vi.unstubAllGlobals();
});

it('uses only the selected free model, checks the key separately and records the actual answer source', async () => {
  const origin = vi.fn();
  chat(reply('<think>omit</think>Good'));
  expect(await getSummary('Book', 'de', 'simple', origin)).toBe('Good');
  expect(origin).toHaveBeenCalledWith({
    provider: 'openrouter',
    model: id,
    actualModel: id,
    cost: 0,
  });
  expect(send.mock.calls.map(([url]) => url)).toEqual(
    ['key', 'models', 'chat/completions'].map((s) => 'https://openrouter.ai/api/v1/' + s),
  );
  const headers = send.mock.calls.map(([, init]) => new Headers(init?.headers));
  expect(headers.map((h) => h.has('authorization'))).toEqual([true, false, true]);
  expect(headers.some((h) => h.has('anthropic-version') || h.has('x-goog-api-key'))).toBe(false);
  const body = JSON.parse(String(send.mock.calls[2][1]?.body));
  expect(body.model).toBe(id);
  expect(body.models).toBeUndefined();
  expect(body.provider).toEqual({
    allow_fallbacks: false,
    require_parameters: true,
    data_collection: 'deny',
    max_price: { prompt: 0, completion: 0, request: 0, image: 0 },
  });
  expect(JSON.stringify(localStorage).includes(key())).toBe(false);
  expect(JSON.stringify(sessionStorage).includes(key())).toBe(false);
});
it.each([
  () => answerFromText('question', 'text', 'de'),
  () => generateStory('story', 'de'),
  ...[
    generateDailyHistoricalEvent,
    generateRetroGamingNote,
    generateMuseumExhibitConcept,
    generateFilmDoubleFeatureConcept,
    generateRadioShowConcept,
    findLibraryConnections,
  ].map((fn) => () => fn(['book'], 'de')),
  () => askAboutImage({ data: 'AAAA', mimeType: 'image/png' }, 'question', 'de'),
])('returns text through the shared client %#', async (task) => {
  chat(reply('Text'));
  await expect(task()).resolves.toBe('Text');
});
it('requests strict schemas and validates structured results', async () => {
  const entities = { people: ['Ada'], places: [], organizations: [], dates: [] };
  chat(reply('Result: ' + JSON.stringify(entities)));
  expect(await extractEntities('Text', 'de')).toEqual(entities);
  const schema = JSON.parse(String(send.mock.calls[2][1]?.body)).response_format.json_schema;
  expect(schema.strict).toBe(true);
  expect(schema.schema.additionalProperties).toBe(false);
  chat(reply('{"tags":["a"],"collections":[]}'));
  expect(await organizeLibraryItems([{ title: 'book' }], 'de')).toEqual({
    tags: ['a'],
    collections: [],
  });
  chat(reply('{"recommendations":["bad","a"]}'));
  expect(await recommendGames('game', [{ identifier: 'a', title: 'A' }])).toEqual(['a']);
  chat(reply('{"description":"test","tags":[]}'));
  expect(await analyzeImage('AAAA', 'image/png', 'de')).toEqual({ description: 'test', tags: [] });
});
it('does not send content after a price change', async () => {
  chat({}, { ...model, pricing: { ...model.pricing, request: '0.01' } });
  await expect(generateStory('text', 'en')).rejects.toMatchObject({ code: 'PRICE' });
  expect(send.mock.calls.length).toBe(2);
});
it.each([
  { data: [model], error: { message: 'Incomplete catalog' } },
  { data: [model, { id, pricing: { ...model.pricing, prompt: '1' } }] },
  { data: [{ id, pricing: { ...model.pricing, prompt: '1' } }, model] },
])('does not send content with an ambiguous public catalog %#', async (catalog) => {
  send.mockResolvedValueOnce(response(catalog));
  send.mockResolvedValueOnce(response(reply('Text')));
  await expect(generateStory('text', 'en')).rejects.toMatchObject({ code: 'INVALID_FORMAT' });
  expect(send.mock.calls.map(([url]) => url)).toEqual([
    'https://openrouter.ai/api/v1/key',
    'https://openrouter.ai/api/v1/models',
  ]);
});

it('rejects incompatible structured tasks before sending any image', async () => {
  chat({}, { ...model, supported_parameters: ['max_tokens'] });
  await expect(analyzeImage('AAAA', 'image/png', 'en')).rejects.toMatchObject({
    code: 'CAPABILITY',
  });
  expect(send.mock.calls.length).toBe(2);
});
it('invalidates a queued request when disconnected', async () => {
  const work = generateStory('text', 'en');
  disconnect();
  await expect(work).rejects.toMatchObject({ code: 'CANCELLED' });
  expect(send.mock.calls.length).toBe(1);
});

it('rejects a top-level error even alongside a plausible completion', async () => {
  chat({ ...reply('Text'), error: 'failed' });
  await expect(generateStory('text', 'en')).rejects.toMatchObject({ code: 'UNAVAILABLE' });
});

it('cancels a pending connection when AI is switched off', async () => {
  disconnect();
  let resolve!: (value: Response) => void;
  send.mockReturnValueOnce(
    new Promise<Response>((done) => {
      resolve = done;
    }),
  );
  const pending = connect(key(), new AbortController().signal);
  await Promise.resolve();
  store.set(settingsAtom, (prev) => ({ ...prev, enableAiFeatures: false }));
  resolve(response({ data: { usage: 0, limit: null } }));
  await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
});

it('cancels immediately while an older service worker is silent', async () => {
  const postMessage = vi.fn();
  vi.stubGlobal('navigator', { serviceWorker: { controller: { postMessage } } });
  const scope = new AbortController();
  const pending = connect(key(), scope.signal);
  expect(postMessage).toHaveBeenCalledOnce();
  scope.abort();
  await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
  expect(send).toHaveBeenCalledOnce();
}, 1000);

it('accepts a current alias but excludes tool-only models lacking the output limit', async () => {
  const { parseCatalog } = await import('@/services/ai/openrouter/catalog');
  const list = parseCatalog({
    data: [
      { ...model, id: '~lab/latest:free', supported_parameters: ['max_tokens'] },
      { ...model, id: 'studio/tool:free', supported_parameters: ['tools'] },
    ],
  });
  expect(list.map((m) => m.id)).toEqual(['~lab/latest:free']);
});

it('reserves context for visual tokens before submitting any image', async () => {
  chat(reply('Text'), { ...model, context_length: 3000 });
  await expect(
    askAboutImage({ data: 'AAAA', mimeType: 'image/png' }, 'Question', 'en'),
  ).rejects.toMatchObject({ code: 'CONTEXT' });
  expect(send).toHaveBeenCalledTimes(2);
});
