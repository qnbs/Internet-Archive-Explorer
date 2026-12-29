import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { StrictMode } from 'react';
import { expect, it, vi } from 'vitest';
import { AIToolsTab } from '@/components/AIToolsTab';
import { extractEntities } from '@/services/aiService';
import { defaultSettings, settingsAtom } from '@/store/settings';
import { MediaType } from '@/types';

const state = vi.hoisted(() => ({ language: 'en' }));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: state.language, t: (key: string) => key }),
}));
vi.mock('@/hooks/useSearchAndGo', () => ({ useSearchAndGo: () => vi.fn() }));
vi.mock('@/store/aiAccess', async () => ({ aiReadyAtom: (await import('jotai')).atom(true) }));
vi.mock('@/services/aiService', () => ({
  extractEntities: vi.fn(async () => {
    throw new Error('test failure');
  }),
}));
it('does not silently retry extraction on a language change, but uses that language for manual retry', async () => {
  const store = getDefaultStore();
  store.set(settingsAtom, { ...defaultSettings, autoRunEntityExtraction: true });
  const item = { identifier: 'a', title: 'A', publicdate: '', mediatype: MediaType.Texts };
  const view = () => (
    <StrictMode>
      <AIToolsTab
        item={item}
        textContent="Text"
        isLoadingText={false}
        textError={null}
        isRetrying={false}
        onRetry={vi.fn()}
        onClose={vi.fn()}
      />
    </StrictMode>
  );
  const page = render(view());
  await screen.findByRole('alert');
  state.language = 'de';
  page.rerender(view());
  expect(extractEntities).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
  await waitFor(() => expect(extractEntities).toHaveBeenCalledTimes(2));
  expect(vi.mocked(extractEntities).mock.calls[1][1]).toBe('de');
});
