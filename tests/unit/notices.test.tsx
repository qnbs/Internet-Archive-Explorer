import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { NoticeArea } from '@/components/NoticeArea';
import { ToastProvider, useToast } from '@/contexts/ToastContext';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { modalAtom } from '@/store/app';
import {
  type BeforeInstallPromptEvent,
  deferredPromptAtom,
  installRefusedAtAtom,
  isAppInstalledAtom,
  waitingWorkerAtom,
} from '@/store/pwa';
import type { ToastType } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));

const store = getDefaultStore();
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const browserPrompt = (outcome: 'accepted' | 'dismissed' = 'accepted') =>
  ({
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome, platform: 'web' }),
  }) as unknown as BeforeInstallPromptEvent;

const Say: React.FC<{ message: string; type: ToastType }> = ({ message, type }) => {
  const { addToast } = useToast();
  useEffect(() => addToast(message, type), [addToast, message, type]);
  return null;
};
const show = (children?: React.ReactNode) =>
  render(
    <ToastProvider>
      {children}
      <NoticeArea />
    </ToastProvider>,
  );
const offer = () => screen.queryByRole('region', { name: 'installBanner:title' });

beforeEach(() => {
  vi.useFakeTimers();
  store.set(modalAtom, { type: 'none' });
  store.set(deferredPromptAtom, null);
  store.set(installRefusedAtAtom, 0);
  store.set(isAppInstalledAtom, false);
  store.set(waitingWorkerAtom, null);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('messages', () => {
  it('go away by themselves, but not while somebody holds them', () => {
    show(<Say message="Saved" type="success" />);
    const message = screen.getByRole('status');
    pass(4000);
    fireEvent.mouseEnter(message);
    pass(60_000);
    expect(screen.getByText('Saved')).toBeTruthy();
    fireEvent.mouseLeave(message);
    pass(5000);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('stay while the focus is on them, even if the mouse leaves, and the other way round', () => {
    show(<Say message="Saved" type="success" />);
    const message = screen.getByRole('status');
    const close = screen.getByRole('button', { name: 'common:close' });
    fireEvent.mouseEnter(message);
    act(() => close.focus());
    fireEvent.mouseLeave(message);
    pass(60_000);
    expect(screen.getByText('Saved')).toBeTruthy();
    fireEvent.mouseEnter(message);
    act(() => close.blur());
    pass(60_000);
    expect(screen.getByText('Saved')).toBeTruthy();
    fireEvent.mouseLeave(message);
    pass(5000);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('interrupt only for an error', () => {
    show(<Say message="Not saved" type="error" />);
    expect(screen.getByRole('alert').textContent).toContain('Not saved');
  });
});

describe('the offer to install', () => {
  it('comes after a moment, asks the browser once and stays away after a no', () => {
    const prompt = browserPrompt();
    store.set(deferredPromptAtom, prompt);
    show();
    expect(offer()).toBeNull();
    pass(1500);
    fireEvent.click(screen.getByRole('button', { name: 'installBanner:install' }));
    expect(prompt.prompt).toHaveBeenCalledOnce();
    act(() => store.set(deferredPromptAtom, browserPrompt()));
    expect(offer()).toBeNull();
    pass(29 * 24 * 60 * 60 * 1000);
    cleanup();
    show();
    pass(1500);
    expect(offer()).toBeNull();
    pass(2 * 24 * 60 * 60 * 1000);
    cleanup();
    show();
    pass(1500);
    expect(offer()).toBeTruthy();
  });

  it('waits a month after somebody closed it', () => {
    store.set(deferredPromptAtom, browserPrompt());
    show();
    pass(1500);
    fireEvent.click(screen.getByRole('button', { name: 'common:close' }));
    expect(offer()).toBeNull();
    for (const [days, isOffered] of [
      [29, false],
      [2, true],
    ] as const) {
      pass(days * 24 * 60 * 60 * 1000);
      cleanup();
      show();
      pass(1500);
      expect(offer() !== null).toBe(isOffered);
    }
  });

  it.each([
    ['dismissed', false],
    ['accepted', true],
  ] as const)(
    'minds the answer "%s" to the browser, also outside the notice',
    async (outcome, isOffered) => {
      store.set(deferredPromptAtom, browserPrompt(outcome));
      const { result } = renderHook(useInstallPrompt);
      await act(() => result.current.install());
      store.set(deferredPromptAtom, browserPrompt());
      show();
      pass(1500);
      expect(offer() !== null).toBe(isOffered);
    },
  );

  it('is not made to people who have the app or whose browser cannot do it', () => {
    show();
    pass(1500);
    expect(offer()).toBeNull();
    act(() => {
      store.set(deferredPromptAtom, browserPrompt());
      store.set(isAppInstalledAtom, true);
    });
    expect(offer()).toBeNull();
  });
});

it('waits with a new version until no dialog is open, and can be put off', () => {
  store.set(waitingWorkerAtom, {} as ServiceWorker);
  store.set(modalAtom, { type: 'commandPalette' });
  show();
  expect(screen.queryByText('updateNotification:title')).toBeNull();
  act(() => store.set(modalAtom, { type: 'none' }));
  expect(screen.getByText('updateNotification:title')).toBeTruthy();
  // One at a time: the offer to install comes after it.
  act(() => store.set(deferredPromptAtom, browserPrompt()));
  pass(1500);
  expect(offer()).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'common:close' }));
  expect(screen.queryByText('updateNotification:title')).toBeNull();
  pass(1500);
  expect(offer()).toBeTruthy();
});

it('asks before deleting with the focus on the way out', () => {
  const onConfirm = vi.fn();
  render(
    <ConfirmationModal title="Delete?" message="Gone" onConfirm={onConfirm} onCancel={vi.fn()} />,
  );
  pass(200);
  expect(document.activeElement?.textContent).toBe('common:cancel');
  fireEvent.click(screen.getByRole('button', { name: 'common:confirm' }));
  expect(onConfirm).toHaveBeenCalledOnce();
});
