import { describe, expect, it } from 'vitest';
import { buildHighlightSegments, findLiteralMatchStarts } from '@/utils/literalTextSearch';

describe('literalTextSearch', () => {
  it('does not treat archive text as HTML when highlighting', () => {
    const hostile = '<img src=x onerror=alert(1)><script>evil</script>';
    const segments = buildHighlightSegments(hostile, 'img');
    const combined = segments.map((s) => s.text).join('');
    expect(combined).toBe(hostile);
    expect(segments.some((s) => s.highlight && s.text === 'img')).toBe(true);
  });

  it('finds case-insensitive literal matches with linear complexity', () => {
    const text = 'Hello hello HELLO';
    expect(findLiteralMatchStarts(text, 'hello')).toEqual([0, 6, 12]);
  });

  it('takes every sign literally and tells accents apart', () => {
    expect(findLiteralMatchStarts('Was? (Ja.) [1] a\\b', '(ja.)')).toEqual([5]);
    expect(findLiteralMatchStarts('Was? (Ja.) [1] a\\b', 'a\\B')).toEqual([15]);
    expect(findLiteralMatchStarts('Café CAFÉ cafe', 'café')).toEqual([0, 5]);
    // Letters of rare scripts take two places in a text.
    expect(findLiteralMatchStarts('𐐀𐐨', '𐐨')).toEqual([0, 2]);
  });

  it('searches a whole book while people type', () => {
    const book = 'Der Wal war weiß und groß. '.repeat(40_000);
    const start = performance.now();
    expect(findLiteralMatchStarts(book, 'wal')).toHaveLength(40_000);
    expect(performance.now() - start).toBeLessThan(500);
  });

  it('ignores overly long queries', () => {
    const text = 'abc';
    const longQuery = 'a'.repeat(201);
    expect(findLiteralMatchStarts(text, longQuery)).toEqual([]);
  });
});
