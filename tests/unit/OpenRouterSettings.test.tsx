import { render, screen } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, expect, it, vi } from 'vitest';
import { OpenRouterSettings } from '@/components/settings/OpenRouterSettings';
import { defaultSettings, settingsAtom } from '@/store/settings';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));
vi.mock('@/hooks/useOpenRouter', () => ({
  useOpenRouterAccess: () => ({
    connected: true,
    method: 'sign-in',
    limits: undefined,
    forget: vi.fn(),
  }),
  useOpenRouterCatalog: vi.fn(),
  useVerifyOpenRouter: () => ({ pending: false, verify: vi.fn(), failure: null, cancel: vi.fn() }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  getDefaultStore().set(settingsAtom, defaultSettings);
});

it('shows the signed-in connection after cached limits have expired', () => {
  getDefaultStore().set(settingsAtom, {
    ...defaultSettings,
    enableAiFeatures: true,
    aiProvider: 'openrouter',
  });
  render(<OpenRouterSettings />);
  expect(screen.getByRole('status').textContent).toBe('common:openRouterSignIn.connected');
  expect(screen.queryByText('settings:provider.checked')).toBeNull();
});

function descriptionFor(control: HTMLElement) {
  const id = control.getAttribute('aria-describedby');
  return id ? document.getElementById(id)?.textContent : null;
}

it('associates the privacy hints with their corresponding controls', () => {
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('navigator', { locks: {} });
  getDefaultStore().set(settingsAtom, {
    ...defaultSettings,
    enableAiFeatures: true,
    aiProvider: 'openrouter',
  });
  render(<OpenRouterSettings />);
  const signIn = screen.getByRole('button', { name: 'settings:provider.signInAction' });
  expect(descriptionFor(signIn)).toBe('settings:provider.signInHint');
  expect(descriptionFor(screen.getByLabelText('settings:provider.key'))).toBe(
    'settings:provider.keyPrivacy',
  );
});
