import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { expect, it, vi } from 'vitest';
import { ImageDetailModal } from '@/components/ImageDetailModal';
import { aiArchiveAtom } from '@/store/aiArchive';
import { defaultSettings, settingsAtom } from '@/store/settings';
import { AIGenerationType, MediaType } from '@/types';

const state = vi.hoisted(() => ({
  language: 'en',
  item: { identifier: 'picture', title: 'Picture', publicdate: '', mediatype: 'image' },
}));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: state.language, t: (key: string) => key }),
}));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ addToast: vi.fn() }) }));
vi.mock('@/contexts/ItemDetailContext', () => ({
  ItemDetailProvider: ({ children }: { children: React.ReactNode }) => children,
  useItemDetailContext: () => ({ item: state.item, metadata: { metadata: {} } }),
}));
vi.mock('@/components/ui/Modal', () => ({
  Modal: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/components/detail/ItemFacts', () => ({ ItemFacts: () => null }));
vi.mock('@/components/ImageStage', () => ({ ImageStage: () => null }));
it('refreshes cached image analysis on a language switch without generating again', async () => {
  const store = getDefaultStore();
  store.set(settingsAtom, defaultSettings);
  const item = { ...state.item, mediatype: MediaType.Image };
  const languages = ['de', 'en'] as const;
  store.set(
    aiArchiveAtom,
    languages.map((language) => ({
      id: language,
      language,
      timestamp: 1,
      type: AIGenerationType.ImageAnalysis,
      source: item,
      tags: [],
      userNotes: '',
      content: { description: 'Result ' + language, tags: [] },
      origin: { provider: 'gemini', model: defaultSettings.geminiModel },
    })),
  );
  const view = () => (
    <ImageDetailModal
      item={item}
      onClose={vi.fn()}
      onCreatorSelect={vi.fn()}
      onUploaderSelect={vi.fn()}
    />
  );
  const page = render(view());
  expect(await screen.findByText(/Result en/)).toBeTruthy();
  state.language = 'de';
  page.rerender(view());
  expect(screen.queryByText(/Result en/)).toBeNull();
  expect(await screen.findByText(/Result de/)).toBeTruthy();
});

vi.mock('@/utils/imageUtils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/imageUtils')>()),
  urlToBase64: vi.fn(async () => ({ base64: 'AAAA', mimeType: 'image/png' })),
}));
const answer = vi.hoisted(() => vi.fn());
vi.mock('@/services/aiService', () => ({ askAboutImage: answer }));
it('cancels a follow-up when the image closes and never archives a late reply', async () => {
  const store = getDefaultStore();
  store.set(settingsAtom, defaultSettings);
  const item = { ...state.item, mediatype: MediaType.Image };
  store.set(aiArchiveAtom, [
    {
      id: 'cached',
      timestamp: 1,
      type: AIGenerationType.ImageAnalysis,
      source: item,
      language: 'en',
      tags: [],
      userNotes: '',
      content: { description: 'Cached', tags: [] },
      origin: { provider: 'gemini', model: defaultSettings.geminiModel },
    },
  ]);
  state.language = 'en';
  let finish!: (value: string) => void;
  answer.mockReturnValue(
    new Promise<string>((resolve) => {
      finish = resolve;
    }),
  );
  const page = render(
    <ImageDetailModal
      item={item}
      onClose={vi.fn()}
      onCreatorSelect={vi.fn()}
      onUploaderSelect={vi.fn()}
    />,
  );
  const input = await screen.findByRole('textbox');
  fireEvent.change(input, { target: { value: 'Question' } });
  fireEvent.click(screen.getByRole('button', { name: 'aiTools:ask' }));
  await waitFor(() => expect(answer).toHaveBeenCalledOnce());
  const signal = answer.mock.calls[0][3].signal;
  page.unmount();
  await act(async () => finish('Late'));
  expect(signal.aborted).toBe(true);
  expect(store.get(aiArchiveAtom)).toHaveLength(1);
});
