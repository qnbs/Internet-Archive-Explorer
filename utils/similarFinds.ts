import { type ArchiveItemSummary, type ArchiveMetadata, MediaType } from '@/types';
import { asPhrase, isTelling, NO_PROPAGANDA, splitTopics } from '@/utils/interests';
import { toList, yearOfWork } from '@/utils/itemFacts';
import {
  fitForShelf,
  IN_REACH,
  isOpenCollection,
  lookedAfterOr,
  preferTrusted,
} from '@/utils/trust';

type Metadata = ArchiveMetadata['metadata'];

const MOST_CREATORS = 2;
const MOST_TOPICS = 8;
const MOST_COLLECTIONS = 4;
/** So many finds fit a row. */
const MOST_SIMILAR = 12;

/** Every audio book is an audio book. They say what kind of find it is, and not what it is about. */
const KIND_WORDS = new Set([
  'librivox',
  'audiobook',
  'audiobooks',
  'audio book',
  'audio books',
  'live concert',
  'podcast',
  '78rpm',
]);

/** Folders for a whole kind of finds. */
const KIND_COLLECTIONS =
  /^(?:softwarelibrary|softwarelibrary_msdos|emulation|stream_only|audio_bookspoetry|inlibrary|printdisabled|internetarchivebooks|deemphasize|no-preview)$/;

const unique = (texts: string[]) => [
  ...new Map(texts.map((text) => [text.toLowerCase(), text])).values(),
];

const topicsOf = (find: Pick<Metadata, 'subject'>) =>
  unique(
    splitTopics(toList(find.subject))
      .map((topic) => topic.trim())
      .filter((topic) => isTelling(topic) && !KIND_WORDS.has(topic.toLowerCase())),
  );

/** What a find has in common with others. */
export const tiesOf = (find: Metadata) => ({
  creators: toList(find.creator).filter(isTelling).slice(0, MOST_CREATORS),
  topics: topicsOf(find).slice(0, MOST_TOPICS),
  collections: toList(find.collection)
    .filter((name) => /^[\w.-]+$/.test(name) && !isOpenCollection(name))
    .filter((name) => !KIND_COLLECTIONS.test(name))
    .slice(0, MOST_COLLECTIONS),
});

const kindOfFind = ({ mediatype }: Metadata) => {
  // Most games that cannot be borrowed start all the same.
  if (mediatype === MediaType.Software) return 'mediatype:software';
  const type = mediatype === MediaType.Audio ? '(audio OR etree)' : mediatype;
  return `mediatype:${type} AND ${IN_REACH}`;
};

const anyOf = (field: string, names: string[]) =>
  `${field}:(${names.map((name) => asPhrase(name)).join(' OR ')})`;

/** What to ask the archive for. An empty text stands for nothing to ask. */
export const similarQueries = (find: Metadata) => {
  const { creators, topics, collections } = tiesOf(find);
  const rules = `${kindOfFind(find)} AND ${NO_PROPAGANDA}`;
  // Key words are the same everywhere. Without this, copies of videos would answer for a classic.
  const within = `${lookedAfterOr(collections)} AND ${rules}`;
  return {
    creator: creators.length > 0 ? `${anyOf('creator', creators)} AND ${within}` : '',
    topic: topics.length > 0 ? `${anyOf('subject', topics)} AND ${within}` : '',
    collection: collections[0] ? `collection:(${collections[0]}) AND ${rules}` : '',
  };
};

/** "Oregon Trail, The" and "MS-DOS: The Oregon Trail (CGA Graphics)" are the same game. */
const nameOfWork = (title: string) => {
  const words = title
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .match(/[\p{L}\p{N}]+/gu)
    ?.join(' ')
    .replace(/^ms dos |\b(?:the|a|an)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return words || title.toLowerCase();
};

/** Volumes and parts of a work are not copies of each other, also if it says so in brackets. */
const partOf = (title: string) =>
  [...title.toLowerCase().matchAll(/\b(v|p|b)(?:ol(?:ume)?|art|t|ook|and)\b[ .]*(\d+|[ivx]+)\b/g)]
    .map(([, unit, number]) => unit + number)
    .join(' ');

interface Work {
  name: string;
  words: string[];
  year?: string;
}

const workOf = (title: string, creator: string | string[] | undefined, year?: string): Work => ({
  name: `${nameOfWork(title)}|${partOf(title)}`,
  words:
    toList(creator)
      .join(' ')
      .toLowerCase()
      .match(/\p{L}{3,}/gu) ?? [],
  year,
});

/** Two poets can have "Collected Poems", and a film can be named by its studio or its director. */
const isSameWork = (one: Work, two: Work) => {
  if (one.name !== two.name) return false;
  if (one.words.length === 0 || two.words.length === 0) return true;
  if (one.words.some((word) => two.words.includes(word))) return true;
  return one.year !== undefined && one.year === two.year;
};

type Finds = readonly ArchiveItemSummary[];

/**
 * Leaves out the find itself, what another row shows, other copies of these works, and what
 * nobody can open.
 */
const othersOf = (find: Metadata, finds: Finds, shown: Finds) => {
  const seen = [
    workOf(find.title, find.creator, yearOfWork(find)),
    ...shown.map(({ title, creator, year }) => workOf(title, creator, year)),
  ];
  return preferTrusted(
    fitForShelf(finds).filter((other) => {
      const work = workOf(other.title, other.creator, other.year);
      if (other.identifier === find.identifier) return false;
      if (seen.some((known) => isSameWork(known, work))) return false;
      seen.push(work);
      return true;
    }),
  );
};

export const similarBy = (find: Metadata, finds: Finds, shown: Finds = []) =>
  othersOf(find, finds, shown).slice(0, MOST_SIMILAR);

const YEARS_APART = 20;
const nearness = (year: string | undefined, other: string | undefined) => {
  if (!year || !other) return 0;
  return Math.max(0, 1 - Math.abs(Number(year) - Number(other)) / YEARS_APART) / 5;
};

/** The finds that share the most telling key words first. A rare one says more than a common one. */
export const similarByTopic = (find: Metadata, finds: Finds, shown: Finds = []) => {
  const own = new Map(topicsOf(find).map((topic) => [topic.toLowerCase(), topic]));
  const sharedBy = (other: ArchiveItemSummary) =>
    topicsOf(other)
      .map((topic) => topic.toLowerCase())
      .filter((topic) => own.has(topic));
  const counts = new Map<string, number>();
  const others = othersOf(find, finds, shown).map((other) => ({ other, shared: sharedBy(other) }));
  for (const topic of others.flatMap(({ shared }) => shared)) {
    counts.set(topic, (counts.get(topic) ?? 0) + 1);
  }
  const weightOf = (topic: string) => 1 / Math.sqrt(counts.get(topic) ?? 1);
  const year = yearOfWork(find);
  const chosen = others
    .filter(({ shared }) => shared.length > 0)
    .map(({ other, shared }) => ({
      other,
      shared,
      weight:
        shared.reduce((sum, topic) => sum + weightOf(topic), 0) + nearness(year, yearOfWork(other)),
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, MOST_SIMILAR);
  const named = new Set(chosen.flatMap(({ shared }) => shared));
  return {
    finds: chosen.map(({ other }) => other),
    /** The key words behind the row, in the order of the find. */
    topics: [...own].filter(([topic]) => named.has(topic)).map(([, name]) => name),
  };
};
