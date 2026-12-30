import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import HubErrorBoundary from '@/components/HubErrorBoundary';

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key }) }));
afterEach(() => vi.restoreAllMocks());

const Broken = () => {
  throw new Error('gone');
};

it.each([
  [false, 'common:hubError.offlineTitle'],
  [true, 'common:hubError.title'],
])('with connection: %s, an area that does not load says so', (isOnline, title) => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline);
  render(
    <HubErrorBoundary>
      <Broken />
    </HubErrorBoundary>,
  );
  expect(screen.getByText(title)).toBeTruthy();
});
