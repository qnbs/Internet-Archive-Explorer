import { expect, it } from 'vitest';
import { priceClass } from '@/services/ai/openrouter/pricing';

const zero = { prompt: '0', completion: '0.00' };
it.each(['request', 'image', 'internal_reasoning', 'input_cache_read', 'input_cache_write'])(
  'accounts for %s fees',
  (field) => {
    expect(priceClass({ ...zero, [field]: '0.00000000001' })).toBe('paid');
  },
);
it.each(['', ' ', '-1', false, null, undefined, NaN, '0x0', '1e-999'])(
  'never treats %j as free',
  (prompt) => {
    expect(priceClass({ ...zero, prompt })).toBe('unknown');
  },
);
it('inherits base rates but checks every conditional exception', () => {
  expect(priceClass(zero)).toBe('free');
  expect(priceClass({ ...zero, overrides: [{ min_prompt_tokens: 1000, completion: '0' }] })).toBe(
    'free',
  );
  expect(
    priceClass({ ...zero, overrides: [{ utc_start: 1200, utc_end: 1400, request: '0.01' }] }),
  ).toBe('paid');
  expect(priceClass({ ...zero, overrides: [{ unrecognized: '0' }] })).toBe('unknown');
  expect(priceClass({ ...zero, overrides: null })).toBe('unknown');
});
