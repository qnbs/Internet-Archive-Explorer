import type { ArchiveMetadata } from '@/types';

type Metadata = ArchiveMetadata['metadata'];

export const toList = (value: string | string[] | undefined): string[] =>
  value === undefined ? [] : [value].flat().filter((entry) => entry.trim() !== '');

/** The year in which the work appeared, or undefined if the archive does not know it. */
export const yearOfWork = ({ year, date }: Pick<Metadata, 'year' | 'date'>): string | undefined =>
  year ?? /^\d{4}/.exec(date ?? '')?.[0];

/** "CC BY-NC 3.0" for a Creative Commons address, `null` for the public domain. */
export const licenseName = (url: string): string | null | undefined => {
  if (/creativecommons\.org\/(publicdomain|licenses\/publicdomain)/.test(url)) return null;
  const [, terms, version] = /creativecommons\.org\/licenses\/([a-z-]+)\/([\d.]+)/.exec(url) ?? [];
  return terms && `CC ${terms.toUpperCase()} ${version}`;
};

/** The address of a file. Names can contain folders, whose slashes must stay. */
export const fileUrl = (identifier: string, name: string): string =>
  `https://archive.org/download/${encodeURIComponent(identifier)}/${name
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
