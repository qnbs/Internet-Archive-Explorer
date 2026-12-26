import { render, screen } from '@testing-library/react';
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
