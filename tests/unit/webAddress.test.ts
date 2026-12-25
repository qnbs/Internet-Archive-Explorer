import { expect, it } from 'vitest';
import { toWebAddress } from '@/utils/webAddress';

it.each([
  ['HTTPS://Example.com/Page', 'https://example.com/Page'],
  ['https://EXAMPLE.COM\\PaGe', 'https://example.com\\PaGe'],
  ['https://1.2.3.4\\Page', 'https://1.2.3.4\\Page'],
  ['https://1.2.3.4./Page', 'https://1.2.3.4./Page'],
  ['1.5', null],
])('turns %s into %s', (typed, address) => {
  expect(toWebAddress(typed)).toBe(address);
});
