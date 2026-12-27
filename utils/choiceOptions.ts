import { foldLanguage } from './itemLanguages';

export interface Choice {
  value: string;
  label: string;
  code?: string;
  native?: string;
  keywords?: string;
  disabled?: boolean;
  custom?: boolean;
}

type MatchBucket = 'direct' | 'exact' | 'match';

function classifyChoice(row: Choice, needle: string, words: readonly string[]): MatchBucket | null {
  const keys = [row.label, row.value, row.code, row.native, row.keywords].filter(Boolean).join(' ');
  const text = foldLanguage(keys);
  if (!words.every((part) => text.includes(part))) return null;
  const direct = [row.value, row.label, row.code, row.native].some(
    (part) => Boolean(part) && foldLanguage(part as string) === needle,
  );
  if (direct) return 'direct';
  if (needle.length <= 3 && text.split(/\s+/).includes(needle)) return 'exact';
  return 'match';
}

function canAppendCustom(
  allowRaw: boolean,
  value: string,
  buckets: { direct: Choice[]; exact: Choice[]; match: Choice[] },
): boolean {
  if (!allowRaw || !value) return false;
  if (buckets.direct.length > 0 || buckets.exact.length > 0) return false;
  return !buckets.match.some((item) => item.value === value);
}

// Match only for presentation. Unknown archive values remain literal identifiers.
export function matchChoices(rows: readonly Choice[], input: string, allowRaw: boolean) {
  const needle = foldLanguage(input);
  if (!needle) return rows;
  const buckets: { direct: Choice[]; exact: Choice[]; match: Choice[] } = {
    direct: [],
    exact: [],
    match: [],
  };
  const words = needle.split(/\s+/);
  for (const row of rows) {
    const bucket = classifyChoice(row, needle, words);
    if (bucket) buckets[bucket].push(row);
  }
  const value = input.trim();
  if (canAppendCustom(allowRaw, value, buckets)) {
    buckets.match.push({ value, label: value, custom: true });
  }
  return [...buckets.direct, ...buckets.exact, ...buckets.match];
}
