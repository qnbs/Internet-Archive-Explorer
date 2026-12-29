import type { ArchiveMetadata, RightsNote } from '@/types';
import { licenseName, toList, yearOfWork } from '@/utils/itemFacts';

/** The collections of museums and archives that the app shows by name. */
const HOLDERS: ReadonlyMap<string, string> = new Map([
  ['metropolitanmuseumofart-gallery', 'The Metropolitan Museum of Art'],
  ['clevelandart', 'The Cleveland Museum of Art'],
  ['brooklynmuseum', 'Brooklyn Museum'],
  ['nasa', 'NASA'],
  ['flickrcommons', 'Flickr Commons'],
]);

const toOneLine = (text = '') => text.replace(/\s+/g, ' ').trim();

/** Who keeps the work, if it comes from one of the known collections. */
export const holderOf = ({
  collection,
}: Pick<ArchiveMetadata['metadata'], 'collection'>): string | undefined =>
  toList(collection)
    .map((name) => HOLDERS.get(name))
    .find(Boolean);

/** What the holder says about the rights in its own words. Some add links. */
export const rightsOf = ({ rights }: ArchiveMetadata['metadata']): RightsNote | null => {
  if (!rights) return null;
  const page = new DOMParser().parseFromString(rights, 'text/html');
  for (const end of page.querySelectorAll('br, p, div, li')) end.after(' ');
  const text = toOneLine(page.body.textContent ?? '');
  if (!text) return null;
  const links = [...page.querySelectorAll('a')]
    .map((link) => link.getAttribute('href') ?? '')
    .filter((href) => /^https?:\/\//i.test(href));
  return { text, links: [...new Set(links)] };
};

/** One line to put below the picture elsewhere, made only of what the archive says. */
export const creditFor = ({ metadata }: Pick<ArchiveMetadata, 'metadata'>): string => {
  const { identifier, title, creator, licenseurl } = metadata;
  const year = yearOfWork(metadata);
  const license = licenseurl && (licenseName(licenseurl) ?? licenseurl);
  const work = `${toOneLine(title || identifier)}${year ? ` (${year})` : ''}`;
  const credit = [
    [
      toList(creator)
        .map((name) => toOneLine(name))
        .join(', '),
      work,
    ]
      .filter(Boolean)
      .join(': '),
    holderOf(metadata),
    license,
    `https://archive.org/details/${encodeURIComponent(identifier)}`,
  ]
    .filter(Boolean)
    .join('. ');
  return toOneLine(credit);
};
