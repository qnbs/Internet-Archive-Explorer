import type { ArchiveMetadata } from '@/types';
import { licenseName, toList, yearOfWork } from '@/utils/itemFacts';

type Metadata = ArchiveMetadata['metadata'];

/** The collections of museums and archives that the app shows by name. */
const HOLDERS: ReadonlyMap<string, string> = new Map([
  ['metropolitanmuseumofart-gallery', 'The Metropolitan Museum of Art'],
  ['clevelandart', 'The Cleveland Museum of Art'],
  ['brooklynmuseum', 'Brooklyn Museum'],
  ['nasa', 'NASA'],
  ['flickrcommons', 'Flickr Commons'],
]);

/** Who keeps the work, if it comes from one of the known collections. */
export const holderOf = ({ collection }: Pick<Metadata, 'collection'>): string | undefined =>
  toList(collection)
    .map((name) => HOLDERS.get(name))
    .find(Boolean);

export interface RightsNote {
  text: string;
  href?: string;
}

/** What the holder says about the rights in its own words. Some write it as a link. */
export const rightsOf = ({ rights }: Metadata): RightsNote | null => {
  if (!rights) return null;
  const page = new DOMParser().parseFromString(rights, 'text/html');
  const text = page.body.textContent?.trim();
  if (!text) return null;
  const href = page.querySelector('a')?.getAttribute('href') ?? '';
  return { text, ...(/^https?:\/\//.test(href) && { href }) };
};

/** One line to put below the picture elsewhere, made only of what the archive says. */
export const creditFor = ({ metadata }: Pick<ArchiveMetadata, 'metadata'>): string => {
  const { identifier, title, creator, licenseurl } = metadata;
  const year = yearOfWork(metadata);
  const license = licenseurl && (licenseName(licenseurl) ?? licenseurl);
  const work = `${title}${year ? ` (${year})` : ''}`;
  return [
    [toList(creator).join(', '), work].filter(Boolean).join(': '),
    holderOf(metadata),
    license,
    `https://archive.org/details/${encodeURIComponent(identifier)}`,
  ]
    .filter(Boolean)
    .join('. ');
};
