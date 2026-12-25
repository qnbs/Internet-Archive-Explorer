import type { ArchiveMetadata } from '@/types';

type Metadata = ArchiveMetadata['metadata'];

export const toList = (value: string | string[] | undefined): string[] =>
  value === undefined ? [] : [value].flat().filter((entry) => entry.trim() !== '');

const YEAR = /^\d{4}/;

/** The year in which the work appeared, or undefined if the archive does not know it. */
export const yearOfWork = ({ year, date }: Pick<Metadata, 'year' | 'date'>): string | undefined =>
  (YEAR.exec(year ?? '') ?? YEAR.exec(date ?? ''))?.[0];

const creativeCommonsPath = (address: string): string | undefined =>
  /^https?:\/\/(?:www\.)?creativecommons\.org(\/.*)$/.exec(address)?.[1];

/** "CC BY-NC 3.0" for a Creative Commons address, `null` for the public domain. */
export const licenseName = (address: string): string | null | undefined => {
  const path = creativeCommonsPath(address);
  if (!path) return undefined;
  if (/^\/(licenses\/)?publicdomain\//.test(path)) return null;
  const [, terms, version] = /^\/licenses\/([a-z-]+)\/([\d.]+)/.exec(path) ?? [];
  return terms && `CC ${terms.toUpperCase()} ${version}`;
};

/** The address of a file. Names can contain folders, whose slashes must stay. */
export const fileUrl = (identifier: string, name: string): string =>
  `https://archive.org/download/${encodeURIComponent(identifier)}/${name
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
