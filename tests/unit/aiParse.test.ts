import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { parseJsonAnswer, stripReasoning } from '@/services/ai/parse';

const tags = z.object({ tags: z.array(z.string()) });

describe('stripReasoning', () => {
  it.each([
    ['a closed block', '<think>hmm {"tags":["no"]}</think>\nAnswer', 'Answer'],
    ['several blocks', '<think>a</think> <thinking>b</thinking>Answer', 'Answer'],
    ['only the closing tag', 'let me see</think>Answer', 'Answer'],
    [
      'a tag in the answer',
      '<think>a</think>Use <think>b</think> tags',
      'Use <think>b</think> tags',
    ],
    ['a tag in wrapped JSON', 'Here: {"a":"<think>b</think>"}', 'Here: {"a":"<think>b</think>"}'],
    ['nothing but thoughts', '<think>still thinking', ''],
    ['a tag inside JSON', '{"a":"reads </think>"}', '{"a":"reads </think>"}'],
    ['no reasoning', ' a < b and b > c ', 'a < b and b > c'],
  ])('handles %s', (_name, text, expected) => {
    expect(stripReasoning(text)).toBe(expected);
  });
});

describe('parseJsonAnswer', () => {
  it.each([
    ['plain JSON', '{"tags":["a"]}'],
    ['a code fence', '```json\n{"tags":["a"]}\n```'],
    ['text before and after', 'Sure! Here you go: {"tags":["a"]} Hope {this} helps.'],
    ['an example before the answer', 'The form is {"tags": [...]}. Result: {"tags":["a"]}'],
    ['another object first', '{"note":"x"} {"tags":["a"]}'],
  ])('reads %s', (_name, text) => {
    expect(parseJsonAnswer(text, tags)).toEqual({ tags: ['a'] });
  });

  it('is not confused by brackets and quotes inside strings', () => {
    const value = { tags: ['a } b', 'say "hi" ]', 'back\\slash'] };
    expect(parseJsonAnswer(`x ${JSON.stringify(value)} y`, tags)).toEqual(value);
  });

  it.each(['', 'no json', '{"tags":["a"', '{"tags":"a"}', '[]'])('rejects %j', (text) => {
    expect(() => parseJsonAnswer(text, tags)).toThrowError(
      expect.objectContaining({ code: 'INVALID_FORMAT' }),
    );
  });
});
