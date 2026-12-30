import { fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { describe, expect, it, vi } from 'vitest';
import { ContentCarousel } from '@/components/ContentCarousel';
import { creditOf, kindOf } from '@/components/shelf/finds';
import { type ArchiveItemSummary, MediaType } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

const film: ArchiveItemSummary = {
  identifier: 'moon',
  title: 'A Trip to the Moon',
  creator: ['Georges Méliès', 'Star Film'],
  publicdate: '2015-01-01T00:00:00Z',
  year: '1902',
  mediatype: MediaType.Movies,
};

const renderShelf = (props: Partial<Parameters<typeof ContentCarousel>[0]> = {}) =>
  render(
    <Provider store={createStore()}>
      <ContentCarousel title="Films" items={[film]} isLoading={false} error={null} {...props} />
    </Provider>,
  );

describe('credit line', () => {
  it('names the authors and the year of the work, not of the upload', () => {
    expect(creditOf(film)).toBe('Georges Méliès, Star Film, 1902');
    expect(creditOf({ ...film, year: undefined })).toBe('Georges Méliès, Star Film');
    expect(creditOf({ ...film, creator: undefined, year: undefined })).toBe('');
  });

  it('treats unknown types as a collection', () => {
    expect(kindOf({ mediatype: 'data' as MediaType })).toBe('collection');
    expect(kindOf({ mediatype: 'constructor' as MediaType })).toBe('collection');
  });
});

describe('shelf', () => {
  it('draws a sleeve when both addresses of the archive have no picture', () => {
    const { container } = renderShelf();
    for (const address of ['https://archive.org/cors/', 'https://archive.org/download/']) {
      const picture = container.querySelector('img');
      expect(picture?.src).toContain(address);
      fireEvent.error(picture as HTMLImageElement);
    }
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getAllByText('A Trip to the Moon')).toHaveLength(2);
  });

  it('offers to try again after an error', () => {
    const onRetry = vi.fn();
    renderShelf({ error: 'Not reachable', items: [], onRetry });
    expect(screen.getByRole('alert').textContent).toContain('Not reachable');
    fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('announces that it is loading', () => {
    renderShelf({ isLoading: true, items: [] });
    expect(screen.getByRole('region', { name: 'Films' }).getAttribute('aria-busy')).toBe('true');
  });
});
