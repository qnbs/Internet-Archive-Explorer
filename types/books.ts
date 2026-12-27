import type { SearchSort } from './search';

export interface BookDiscoveryFilters {
  query: string;
  language?: string;
  yearStart?: number;
  yearEnd?: number;
  sort: SearchSort;
}

export type BookSourceStatus =
  | 'unknown'
  | 'restricted'
  | 'plainTextReady'
  | 'filesOnly'
  | 'unavailable';

export interface BookSourceAssessment {
  status: BookSourceStatus;
  isRestricted: boolean;
  plainTextFile: string | null;
  ebookFormats: string[];
  detailsUrl: string;
}
