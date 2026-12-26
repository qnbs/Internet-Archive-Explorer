export type PriceClass = 'free' | 'paid' | 'unknown';

// OpenRouter reports decimal USD strings per unit. Never round a tiny charge to zero.
const fields = new Set([
  'prompt',
  'completion',
  'request',
  'image',
  'image_token',
  'image_output',
  'audio',
  'audio_output',
  'internal_reasoning',
  'input_cache_read',
  'input_cache_write',
  'input_cache_write_1h',
  'input_audio_cache',
  'web_search',
]);
const conditions = new Set([
  'min_prompt_tokens',
  'min_unit_index',
  'utc_start',
  'utc_end',
  'utc_days',
]);

function classify(value: unknown): PriceClass {
  if (typeof value !== 'string' || !/^\d+(?:\.\d+)?$/.test(value)) return 'unknown';
  return /[1-9]/.test(value) ? 'paid' : 'free';
}

function rateFields(row: Record<string, unknown>, override: boolean): PriceClass[] {
  const result: PriceClass[] = [];
  for (const [key, value] of Object.entries(row)) {
    if (override && conditions.has(key)) continue;
    if (!override && key === 'overrides') continue;
    result.push(fields.has(key) ? classify(value) : 'unknown');
  }
  return result.length ? result : ['unknown'];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** Check every tier. A higher charge at any time or context size rules out free routing. */
export function priceClass(pricing: unknown): PriceClass {
  if (!isRecord(pricing)) return 'unknown';
  const rates = [
    classify(pricing.prompt),
    classify(pricing.completion),
    ...rateFields(pricing, false),
  ];
  const tiers = pricing.overrides === undefined ? [] : pricing.overrides;
  if (!Array.isArray(tiers)) return 'unknown';
  for (const tier of tiers) {
    if (!isRecord(tier)) return 'unknown';
    rates.push(...rateFields(tier, true));
  }
  if (rates.includes('unknown')) return 'unknown';
  return rates.includes('paid') ? 'paid' : 'free';
}
