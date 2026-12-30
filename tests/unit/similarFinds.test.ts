import { describe, expect, it } from 'vitest';
import { type ArchiveItemSummary, type ArchiveMetadata, MediaType } from '@/types';
import { readableName } from '@/utils/itemFacts';
import { similarBy, similarByTopic, similarQueries, tiesOf } from '@/utils/similarFinds';

type Metadata = ArchiveMetadata['metadata'];

const find = (extra: Partial<Metadata> = {}): Metadata => ({
  identifier: 'own',
  title: 'Duck and Cover',
  publicdate: '',
  mediatype: MediaType.Movies,
  collection: 'prelinger',
  ...extra,
});

const other = (
  title: string,
  subject?: string | string[],
  extra: Partial<ArchiveItemSummary> = {},
): ArchiveItemSummary => ({
  identifier: title.toLowerCase().replace(/\W+/g, '-'),
  title,
  publicdate: '',
  mediatype: MediaType.Movies,
  collection: ['prelinger'],
  subject,
  ...extra,
});

const titles = (finds: ArchiveItemSummary[]) => finds.map(({ title }) => title);

describe('what a find has in common with others', () => {
  it('leaves out words and collections that say nothing', () => {
    expect(
      tiesOf(
        find({
          creator: ['Unknown', 'F. Scott Fitzgerald'],
          subject: ['librivox; Audiobook; Short story', 'short story', 'Audio'],
          collection: ['librivoxaudio', 'audio_bookspoetry', 'fav-somebody', 'opensource_audio'],
        }),
      ),
    ).toEqual({
      creators: ['F. Scott Fitzgerald'],
      topics: ['short story'],
      collections: ['librivoxaudio'],
    });
  });

  it('asks for different finds if two from one collection are about different things', () => {
    const atom = similarQueries(find({ subject: 'Atomic-nuclear: Civil defense' }));
    const fruit = similarQueries(find({ subject: 'Agriculture: Bananas' }));
    expect(atom.topic).toContain('subject:("Atomic-nuclear: Civil defense")');
    expect(fruit.topic).toContain('subject:("Agriculture: Bananas")');
    expect(atom.collection).toBe(fruit.collection);
  });

  it('only asks where somebody looks after the finds, and for what can be opened', () => {
    const { creator, topic } = similarQueries(
      find({ creator: 'A "Creator"', subject: 'Trains', collection: ['small-museum'] }),
    );
    expect(creator).toContain('creator:("A \\"Creator\\"")');
    for (const query of [creator, topic]) {
      expect(query).toMatch(/collection:\(prelinger OR .* OR small-museum\)/);
      expect(query).toContain(' OR identifier:(Frankenstein_1910');
      expect(query).toContain('mediatype:movies AND NOT access-restricted-item:true');
    }
  });

  it('asks for nothing if there is nothing to go by', () => {
    const nothing = { creator: '', topic: '', collection: '' };
    expect(similarQueries(find({ collection: ['opensource_movies', 'fav-x'] }))).toEqual(nothing);
    expect(similarQueries(find({ collection: 'x) OR title:(y' }))).toEqual(nothing);
  });

  it('asks for concerts and other sound together, and for games that cannot be downloaded', () => {
    const ask = (mediatype: MediaType) => similarQueries(find({ mediatype })).collection;
    expect(ask(MediaType.Audio)).toContain('mediatype:(audio OR etree)');
    expect(ask(MediaType.Software)).not.toContain('access-restricted-item');
  });
});

describe('finds like this one', () => {
  it('leave out the find itself, copies of a work, and what nobody can open', () => {
    const game = find({ title: 'Oregon Trail, The', mediatype: MediaType.Software });
    const finds = [
      other('Own', undefined, { identifier: 'own' }),
      other('MS-DOS: The Oregon Trail (CGA Graphics)'),
      other('Number Munchers'),
      other('Number Munchers (CGA)', undefined, { identifier: 'copy' }),
      other('Locked', undefined, { 'access-restricted-item': 'true' }),
      other('七人の侍'),
      other('羅生門'),
    ];
    expect(titles(similarBy(game, finds))).toEqual(['Number Munchers', '七人の侍', '羅生門']);
  });

  it('are not taken for copies if only the title is the same', () => {
    const poems = (identifier: string, creator?: string, year?: string) =>
      other('Collected Poems', undefined, { identifier, creator, year });
    const finds = [
      other('History (Volume 1)', undefined, { identifier: 'one' }),
      other('History (Volume 2)', undefined, { identifier: 'two' }),
      other('History (Vol. 2) [scan]', undefined, { identifier: 'same-volume' }),
      poems('yeats', 'Yeats, W. B. (William Butler)', '1933'),
      poems('yeats-again', 'William Butler Yeats', '1950'),
      poems('plath', 'Plath, Sylvia', '1981'),
      poems('nobody'),
      poems('publisher', 'Faber', '1981'),
    ];
    const ids = similarBy(find(), finds).map(({ identifier }) => identifier);
    expect(ids).toEqual(['one', 'two', 'yeats', 'plath']);
  });

  it('put rare words in common before common ones, and near years before far ones', () => {
    const own = find({ subject: ['Animation', 'Civil defense', 'Turtles'], year: '1951' });
    const finds = [
      other('Cartoon', 'Animation', { year: '1990' }),
      other('Cartoon of that time', 'animation', { year: '1950' }),
      other('Third cartoon', 'Animation'),
      other('Shelter', 'Civil Defense; Radio'),
      other('Not the same word', 'Civil defense in Britain'),
    ];
    const similar = similarByTopic(own, finds);
    expect(titles(similar.finds)).toEqual([
      'Shelter',
      'Cartoon of that time',
      'Cartoon',
      'Third cartoon',
    ]);
    expect(similar.topics).toEqual(['Animation', 'Civil defense']);
  });
});

it.each([
  ['Austen, Jane, 1775-1817', 'Jane Austen'],
  ['Thomson, Hugh, 1860-1920, ill', 'Hugh Thomson'],
  ['Wells, H. G. (Herbert George), 1866-1946', 'H. G. Wells'],
  ['MECC, The Learning Company', 'MECC, The Learning Company'],
  ['Archer Productions, Inc.', 'Archer Productions, Inc.'],
  ['F. Scott Fitzgerald', 'F. Scott Fitzgerald'],
])('writes the name %s as %s', (name, readable) => {
  expect(readableName(name)).toBe(readable);
});
