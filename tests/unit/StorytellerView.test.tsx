import { fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { describe, expect, it, vi } from 'vitest';
import StorytellerView from '@/pages/StorytellerView';
import { AiError } from '@/services/ai/errors';
import { generateStory } from '@/services/aiService';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    language: 'de',
    setLanguage: vi.fn(),
    isLoading: false,
    t: (key: string) => {
      const map: Record<string, string> = {
        'storyteller:title': 'Geschichtenerzähler',
        'storyteller:description': 'Ein interaktives Geschichtenerlebnis.',
        'storyteller:promptPlaceholder': 'z.B. ein Piratenabenteuer auf hoher See...',
        'storyteller:generateButton': 'Geschichte generieren',
        'storyteller:generating': 'Wird generiert...',
        'storyteller:initialMessage': 'Geben Sie oben ein Thema ein.',
      };
      return map[key] ?? key;
    },
  }),
}));

vi.mock('@/services/aiService', () => ({
  generateStory: vi.fn(),
}));

describe('StorytellerView mobile layout', () => {
  it('stacks the prompt form on narrow viewports so the submit button is not clipped', () => {
    const store = createStore();
    const { container } = render(
      <Provider store={store}>
        <StorytellerView />
      </Provider>,
    );

    const form = container.querySelector('form');
    const input = screen.getByPlaceholderText('z.B. ein Piratenabenteuer auf hoher See...');
    const submitButton = screen.getByRole('button', { name: 'Geschichte generieren' });
    const heading = screen.getByRole('heading', { level: 1 });

    expect(form).not.toBeNull();
    expect(form?.className).toContain('flex-col');
    expect(form?.className).toContain('sm:flex-row');
    expect(input.className).toContain('min-w-0');
    expect(input.className).toContain('w-full');
    expect(submitButton.className).toContain('w-full');
    expect(submitButton.className).toContain('sm:w-auto');
    expect(heading.className).toContain('flex-wrap');
  });
});

it('explains a failed request instead of showing its code', async () => {
  vi.mocked(generateStory).mockRejectedValue(new AiError('RATE_LIMIT'));
  render(
    <Provider store={createStore()}>
      <StorytellerView />
    </Provider>,
  );
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'A lighthouse' } });
  fireEvent.click(screen.getByRole('button'));
  expect(await screen.findByText('common:aiErrors.rateLimit')).toBeTruthy();
});
