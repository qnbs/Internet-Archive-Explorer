import type { ArchiveMetadata } from '@/types';

type Metadata = ArchiveMetadata['metadata'];

export const toList = (value: string | string[] | undefined): string[] =>
  value === undefined ? [] : [value].flat().filter((entry) => entry.trim() !== '');

/**
 * "Austen, Jane, 1775-1817" as "Jane Austen". Only years show that it is a person: "MECC, The
 * Learning Company" stays as it is.
 */
export const readableName = (name: string): string => {
  const [, family, given] = /^([^,\d]+), ([^,\d]+), (?:ca?\. ?|b\. ?)?\d{4}/.exec(name) ?? [];
  return family && given ? `${given.replace(/ \(.*\)$/, '')} ${family}` : name;
};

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

/** Validate each segment before encoding. A URL parser normalizes dot segments. */
export function archiveFileUrl(identifier: string, name: string, route: 'download' | 'cors') {
  const parts = [identifier, ...name.split('/')];
  if (
    parts.some((part) => !part.trim() || part === '.' || part === '..' || /[\\/\p{Cc}]/u.test(part))
  )
    return;
  try {
    return 'https://archive.org/' + route + '/' + parts.map(encodeURIComponent).join('/');
  } catch {
    return;
  }
}

export const fileUrl = (identifier: string, name: string) =>
  archiveFileUrl(identifier, name, 'download');

const MAX_MANAGED_BYTES = 8 * 1024 * 1024;

export function managedSize(size?: string) {
  if (!size || !/^(0|[1-9]\d*)$/.test(size)) return;
  const bytes = Number(size);
  return bytes <= MAX_MANAGED_BYTES ? bytes : undefined;
}
