import { fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DailyInsight } from '@/components/home/DailyInsight';
import { ToastProvider } from '@/contexts/ToastContext';
import { generateDailyHistoricalEvent } from '@/services/aiService';
import { geminiApiKeyAtom } from '@/store/geminiApiKey';
import { settingsAtom } from '@/store/settings';
import { type ArchiveItemSummary, MediaType } from '@/types';

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ language: 'en', t }) };
});
vi.mock('@/services/aiService', () => ({ generateDailyHistoricalEvent: vi.fn() }));

const finds: ArchiveItemSummary[] = [
  { identifier: 'moon', title: 'A Trip to the Moon', publicdate: '', mediatype: MediaType.Movies },
];

const renderInsight = ({ key = 'not-a-real-key', enabled = true } = {}) => {
  const store = createStore();
  store.set(geminiApiKeyAtom, key);
  store.set(settingsAtom, (settings) => ({ ...settings, enableAiFeatures: enabled }));
  return render(
    <Provider store={store}>
      <ToastProvider>
        <DailyInsight items={finds} />
      </ToastProvider>
    </Provider>,
  );
};

const ask = () => screen.queryByRole('button', { name: 'explorer:generateInsightButton' });

beforeEach(() => {
  vi.mocked(generateDailyHistoricalEvent).mockReset();
});

describe('DailyInsight', () => {
  it('stays away until AI has been set up', () => {
    renderInsight({ key: '' });
    expect(ask()).toBeNull();
  });

  it('stays away when AI is switched off in the settings', () => {
    renderInsight({ enabled: false });
    expect(ask()).toBeNull();
  });

  it('asks only after a click and shows the answer', async () => {
    vi.mocked(generateDailyHistoricalEvent).mockResolvedValue('All of them travel.');
    renderInsight();
    expect(generateDailyHistoricalEvent).not.toHaveBeenCalled();
    fireEvent.click(ask() as HTMLElement);
    expect(await screen.findByText('All of them travel.')).toBeTruthy();
    expect(generateDailyHistoricalEvent).toHaveBeenCalledWith(['A Trip to the Moon'], 'en');
  });
});
