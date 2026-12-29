import { type ArchiveItemSummary, MediaType } from '@/types';

/** A work that is free in the United States and in Germany. */
export interface FreedWork {
  /** Part of the translation keys. */
  key: string;
  item: ArchiveItemSummary;
  /** When it first appeared, which decides in the United States. */
  published: number;
  /** Whose death decides in Germany. None of these works has a second author. */
  author: string;
  died: number;
}

const work = (
  key: string,
  identifier: string,
  title: string,
  [author, died]: [string, number],
  published: number,
  mediatype = MediaType.Texts,
): FreedWork => ({
  key,
  item: {
    identifier,
    title,
    creator: author,
    year: String(published),
    mediatype,
    publicdate: '',
  },
  published,
  author,
  died,
});

/**
 * Each one was opened and checked by hand on 29 December 2026: the work, the edition that was
 * scanned, everybody who had a part in it, and the picture on the front. Nothing gets in here by a
 * query. Dates of death from Wikidata, years from the title pages.
 */
export const FREED_WORKS: readonly FreedWork[] = [
  work('gripsholm', 'in.ernet.dli.2015.168245', 'Schloß Gripsholm', ['Kurt Tucholsky', 1935], 1931),
  work('baal', 'baal00brec', 'Baal', ['Bertolt Brecht', 1956], 1922),
  work('waves', 'in.ernet.dli.2015.2478', 'The Waves', ['Virginia Woolf', 1941], 1931),
  work('gunten', 'jakobvonguntenei24176gut', 'Jakob von Gunten', ['Robert Walser', 1956], 1909),
  work(
    'peacock',
    'peacock_pie_bk_2110_librivox',
    'Peacock Pie',
    ['Walter de la Mare', 1956],
    1913,
    MediaType.Audio,
  ),
  work('trommeln', 'trommeln01bb', 'Trommeln in der Nacht', ['Bertolt Brecht', 1956], 1922),
  work('trent', 'trentslastcase02568gut', 'Trent’s Last Case', ['E. C. Bentley', 1956], 1913),
  work('gehirne', 'gehirnenovellen35435gut', 'Gehirne', ['Gottfried Benn', 1956], 1916),
  work('zuleika', 'zuleikadobsonora01845gut', 'Zuleika Dobson', ['Max Beerbohm', 1956], 1911),
  work('prosa', 'prosastcke33548gut', 'Prosastücke', ['Robert Walser', 1956], 1917),
];

/** Named with the reason why they cannot be opened here. Parts of the translation keys. */
export const NOT_HERE = ['m', 'cityLights', 'tabu', 'pooh', 'recordings'] as const;

/** Where the rules come from. */
export const PUBLIC_DOMAIN_SOURCES = {
  us: 'https://cspd.law.duke.edu/publicdomainday/2027/',
  germany: 'https://www.gesetze-im-internet.de/urhg/__64.html',
} as const;
