/** What a picture shows, no matter who made it, when and where. */
export interface Motif {
  /** Part of the translation key. */
  key: string;
  query: string;
  /** Plain words to go on searching with. */
  words: string;
}

const MUSEUMS = 'metropolitanmuseumofart-gallery OR clevelandart OR brooklynmuseum';

const motif = (key: string, title: string, words: string, without = ''): Motif => ({
  key,
  // The museums have no key words for nudity. "Go on searching" leaves out nothing.
  query: `mediatype:image AND collection:(${MUSEUMS}) AND title:(${title}) AND NOT title:(nude OR nudes OR naked OR erotic OR bacchante OR bathers${without})`,
  words,
});

/**
 * One for each day, in this order. Looked up at archive.org on 29 December 2026. None of these
 * pictures says which language it is in, so there is no choice of a language here.
 */
export const MOTIFS: readonly Motif[] = [
  motif('cats', 'cat OR cats OR kitten', 'cat'),
  motif('winter', 'winter OR snow', 'snow'),
  motif('music', 'lute OR violin OR guitar OR piano OR musician OR musicians', 'musicians'),
  motif('moon', 'moon OR moonlight OR moonlit', 'moonlight'),
  motif('horses', 'horse OR horses', 'horse', ' OR armor OR killing'),
  motif('flowers', 'flowers OR irises OR roses OR peonies OR sunflowers', 'flowers'),
  motif('bridges', 'bridge OR bridges', 'bridge'),
  motif('masks', 'mask OR masks', 'mask'),
  motif('birds', 'bird OR birds OR crane OR cranes OR owl', 'birds'),
  motif('letters', 'reading OR reader OR letter', 'reading'),
  motif('storm', 'storm OR shower OR rain OR "great wave"', 'storm'),
  motif('dragons', 'dragon OR dragons', 'dragon'),
  motif('tea', 'tea OR teapot', 'teapot'),
];
