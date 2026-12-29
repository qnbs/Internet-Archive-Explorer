import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PublicDomainDay } from '@/components/shelf/PublicDomainDay';
import de from '@/locales/de/publicDomain.json';
import en from '@/locales/en/publicDomain.json';
import { modalAtom } from '@/store/app';
import { loadAreaTexts } from '@/store/i18n';
import { placeOfPublicDomainDay } from '@/utils/publicDomainPlace';
import { FREED_WORKS, NOT_HERE } from '@/utils/publicDomainWorks';

vi.mock('@/store/i18n', async (load) => ({
  ...(await load<typeof import('@/store/i18n')>()),
  loadAreaTexts: vi.fn(async () => undefined),
}));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string, values: Record<string, unknown> = {}) =>
      [key, ...Object.values(values)].join(' '),
    language: 'en',
  }),
}));

const show = (today: Date) => {
  vi.useFakeTimers({ toFake: ['Date'], now: today });
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <div data-testid="start">
        <PublicDomainDay place="start" />
      </div>
      <div data-testid="books">
        <PublicDomainDay place="books" />
      </div>
    </QueryClientProvider>,
  );
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the time and place of the shelf', () => {
  it.each([
    ['the last evening before', new Date(2026, 11, 31, 23, 59), null],
    ['the first minute of the day', new Date(2027, 0, 1), 'start'],
    ['the last minute of January', new Date(2027, 0, 31, 23, 59), 'start'],
    ['the first of February', new Date(2027, 1, 1), 'books'],
    ['years later', new Date(2030, 0, 15), 'books'],
  ])('is right on %s', (_name, today, place) => {
    expect(placeOfPublicDomainDay(today)).toBe(place);
  });

  it('shows nothing and loads nothing before the day', () => {
    show(new Date(2026, 11, 31));
    expect(screen.getByTestId('start').childElementCount).toBe(0);
    expect(screen.getByTestId('books').childElementCount).toBe(0);
    expect(loadAreaTexts).not.toHaveBeenCalled();
  });

  it('stands with the books after January, and not on the start page', async () => {
    show(new Date(2027, 1, 1));
    const shelf = await screen.findByRole('region', { name: 'publicDomain:title' });
    expect(screen.getByTestId('books').contains(shelf)).toBe(true);
    expect(screen.getByTestId('start').childElementCount).toBe(0);
  });
});

describe('the works on the shelf', () => {
  it('are free in both countries, and the shelf says why for each', async () => {
    show(new Date(2027, 0, 1));
    await screen.findByRole('region', { name: 'publicDomain:title' });
    expect(screen.getAllByRole('article')).toHaveLength(FREED_WORKS.length);
    for (const { author, died, published } of FREED_WORKS) {
      // 95 years after it appeared, and 70 years after the death, always to the end of the year.
      expect(published + 95).toBeLessThan(2027);
      expect(died + 70).toBeLessThan(2027);
      expect(screen.getAllByText(`publicDomain:freeInUs ${published}`)).not.toHaveLength(0);
      expect(screen.getAllByText(`publicDomain:freeInGermany ${author} ${died}`)).not.toHaveLength(
        0,
      );
    }
  });

  it('open like any other find', async () => {
    show(new Date(2027, 0, 1));
    fireEvent.click(await screen.findByRole('button', { name: /Schloß Gripsholm/ }));
    expect(getDefaultStore().get(modalAtom)).toMatchObject({
      item: { identifier: 'in.ernet.dli.2015.168245' },
    });
  });

  it('have their texts in both languages, and so has everything that is missing', () => {
    for (const texts of [de, en]) {
      expect(Object.keys(texts.why).sort()).toEqual(FREED_WORKS.map(({ key }) => key).sort());
      for (const key of NOT_HERE) expect(texts.notHere[key].reason).toBeTruthy();
    }
  });

  it('do not wait for a connection, because they may be stored', async () => {
    onlineManager.setOnline(false);
    show(new Date(2027, 0, 1));
    expect(await screen.findByRole('region', { name: 'publicDomain:title' })).toBeTruthy();
    onlineManager.setOnline(true);
  });

  it('can be asked for again if they did not load', async () => {
    vi.mocked(loadAreaTexts).mockRejectedValueOnce(new Error('offline'));
    show(new Date(2027, 0, 1));
    fireEvent.click(await screen.findByRole('button', { name: 'common:retry' }));
    expect(await screen.findByRole('region', { name: 'publicDomain:title' })).toBeTruthy();
  });
});
