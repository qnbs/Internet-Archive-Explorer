import type { SearchSort } from './search';

export interface BookDiscoveryFilters {
  query: string;
  language?: string;
  yearStart?: number;
  yearEnd?: number;
  sort: SearchSort;
  lendingOnly?: boolean;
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

export interface BookLendingInfo {
  isBook: boolean;
  isRestricted: boolean;
  inLendingCollection: boolean;
  showLendingPanel: boolean;
  detailsUrl: string | null;
  openLibraryEditionId: string | null;
  openLibraryEditionUrl: string | null;
  loansUrl: string;
  helpUrl: string;
}
