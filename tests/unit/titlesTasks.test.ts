import { expect, it, vi } from 'vitest';
import { generateText } from '@/services/ai/client';
import {
  findCommonThread,
  findLibraryConnections,
  generateFilmDoubleFeatureConcept,
  generateMuseumExhibitConcept,
  generateRadioShowConcept,
  generateRetroGamingNote,
} from '@/services/aiService';

vi.mock('@/services/ai/client', () => ({ generateText: vi.fn(), generateJson: vi.fn() }));

it.each([
  findCommonThread,
  findLibraryConnections,
  generateFilmDoubleFeatureConcept,
  generateMuseumExhibitConcept,
  generateRadioShowConcept,
  generateRetroGamingNote,
])('asks for nothing that the titles do not say (%#)', (task) => {
  const { signal } = new AbortController();
  void task(['Detour', 'Moon'], 'de', undefined, signal);
  const request = vi.mocked(generateText).mock.lastCall?.[0];
  expect(request?.prompt).toBe('TITLES:\n- Detour\n- Moon');
  expect(request?.system).toContain('Rely on the titles alone.');
  expect(request?.system).not.toMatch(/plausible|histor(y|ical)|expert/i);
  expect(request?.signal).toBe(signal);
});
