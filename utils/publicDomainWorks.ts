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

type Facts = Omit<FreedWork, 'item'> & {
  identifier: string;
  title: string;
  mediatype?: MediaType;
};

const work = ({ identifier, title, mediatype = MediaType.Texts, ...facts }: Facts): FreedWork => ({
  ...facts,
  item: {
    identifier,
    title,
    creator: facts.author,
    year: String(facts.published),
    mediatype,
    publicdate: '',
  },
});

/**
 * Each one was opened and checked by hand on 29 December 2026: the work, the edition that was
 * scanned, everybody who had a part in it, and the picture on the front. Nothing gets in here by a
 * query. Dates of death from Wikidata, years from the title pages.
 */
export const FREED_WORKS: readonly FreedWork[] = [
  work({
    key: 'gripsholm',
    identifier: 'in.ernet.dli.2015.168245',
    title: 'Schloß Gripsholm',
    author: 'Kurt Tucholsky',
    died: 1935,
    published: 1931,
  }),
  work({
    key: 'waves',
    identifier: 'in.ernet.dli.2015.2478',
    title: 'The Waves',
    author: 'Virginia Woolf',
    died: 1941,
    published: 1931,
  }),
  work({
    key: 'gunten',
    identifier: 'jakobvonguntenei24176gut',
    title: 'Jakob von Gunten',
    author: 'Robert Walser',
    died: 1956,
    published: 1909,
  }),
  work({
    key: 'peacock',
    identifier: 'peacock_pie_bk_2110_librivox',
    title: 'Peacock Pie',
    author: 'Walter de la Mare',
    died: 1956,
    published: 1913,
    mediatype: MediaType.Audio,
  }),
  work({
    key: 'trommeln',
    identifier: 'trommeln01bb',
    title: 'Trommeln in der Nacht',
    author: 'Bertolt Brecht',
    died: 1956,
    published: 1922,
  }),
  work({
    key: 'trent',
    identifier: 'trentslastcase02568gut',
    title: 'Trent’s Last Case',
    author: 'E. C. Bentley',
    died: 1956,
    published: 1913,
  }),
  work({
    key: 'gehirne',
    identifier: 'gehirnenovellen35435gut',
    title: 'Gehirne',
    author: 'Gottfried Benn',
    died: 1956,
    published: 1916,
  }),
  work({
    key: 'zuleika',
    identifier: 'zuleikadobsonora01845gut',
    title: 'Zuleika Dobson',
    author: 'Max Beerbohm',
    died: 1956,
    published: 1911,
  }),
  work({
    key: 'prosa',
    identifier: 'prosastcke33548gut',
    title: 'Prosastücke',
    author: 'Robert Walser',
    died: 1956,
    published: 1917,
  }),
];

/** Named with the reason why they cannot be opened here. Parts of the translation keys. */
export const NOT_HERE = ['m', 'cityLights', 'tabu', 'pooh', 'baal', 'recordings'] as const;

/** Where the rules come from. */
export const PUBLIC_DOMAIN_SOURCES = {
  us: 'https://cspd.law.duke.edu/publicdomainday/2027/',
  germany: 'https://www.gesetze-im-internet.de/urhg/__64.html',
} as const;
