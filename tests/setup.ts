import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Waiting ends as soon as the condition is met. Slow computers only get more time for it.
configure({ asyncUtilTimeout: 4000 });

class ResizeObserverStub {
  constructor(readonly callback: ResizeObserverCallback) {}
  observe(): void {
    /* jsdom stub for cmdk */
  }
  unobserve(): void {
    /* jsdom stub for cmdk */
  }
  disconnect(): void {
    /* jsdom stub for cmdk */
  }
}
globalThis.ResizeObserver = ResizeObserverStub as typeof ResizeObserver;

if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {
    /* jsdom stub for cmdk */
  };
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// After each test, not before: the last one of a file would stay mounted, and its timers would
// fire once the page is gone.
afterEach(() => {
  cleanup();
});
