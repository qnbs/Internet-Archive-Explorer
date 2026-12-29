import { toWebAddress } from '@/utils/webAddress';

/** The names in the `share_target` of `public/manifest.template.json`. */
const FIELDS = ['url', 'text', 'title'] as const;
/** Longer texts are no search any more. */
const MAX_WORDS_LENGTH = 200;

const count = (text: string, sign: string) => text.split(sign).length - 1;

/** Without the marks of the sentence around it. A bracket that belongs to the address stays. */
const withoutSentence = (address: string): string => {
  const last = address.slice(-1);
  const isExtra =
    /[.,;:!?'"»”]/.test(last) || (last === ')' && count(address, ')') > count(address, '('));
  return isExtra ? withoutSentence(address.slice(0, -1)) : address;
};

/** Android often sends the address inside a text, such as "Look at this: https://…". */
const findAddress = (text: string): string | null => {
  const found = /https?:\/\/\S+/i.exec(text)?.[0];
  if (!found) return null;
  return toWebAddress(found === text ? found : withoutSentence(found));
};

export interface Share {
  /** The shared page, or null if the text names none. */
  address: string | null;
  /** The shared words, to search for them instead. */
  words: string;
}

/** Takes what another app shared out of the address. Returns null if nothing was shared. */
export const takeShare = (params: URLSearchParams): Share | null => {
  if (!FIELDS.some((field) => params.has(field))) return null;
  const [url, text, title] = FIELDS.map((field) => {
    const value = (params.get(field) ?? '').replace(/\s+/g, ' ').trim();
    params.delete(field);
    return value;
  });
  const address =
    findAddress(url) ?? toWebAddress(url) ?? findAddress(text) ?? findAddress(title) ?? null;
  return { address, words: (text || title).slice(0, MAX_WORDS_LENGTH) };
};
