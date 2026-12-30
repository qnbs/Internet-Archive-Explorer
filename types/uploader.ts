import type { ArchiveSearchResponse } from './archive';

export type UploaderTab =
  | 'uploads'
  | 'collections'
  | 'favorites'
  | 'reviews'
  | 'posts'
  | 'webArchive';

/** Also what only curated profiles have. Not to be chosen in the settings. */
export type ProfileTab = UploaderTab | 'about';

export type UploaderCategory =
  | 'archivist'
  | 'institution'
  | 'music'
  | 'community'
  | 'software'
  | 'video'
  | 'history';

export interface Uploader {
  username: string;
  screenname?: string;
  /** The name of an account, such as `@jason_scott`, or what `searchField` looks for. */
  searchUploader: string;
  /** Without it, `searchUploader` is an account or an uploader. */
  searchField?: 'creator' | 'collection';
  /** Holds the collections, if `searchUploader` is not the account itself. */
  account?: string;
  /** Whose picture stands for the profile, if it is not the account or collection itself. */
  picture?: string;
  descriptionKey: string;
  category: UploaderCategory;
  featured?: boolean;
}

export interface UploaderStats {
  total: number;
  movies: number;
  audio: number;
  texts: number;
  image: number;
  software: number;
  collections: number;
  favorites: number;
  reviews: number;
}

/** What one account of archive.org uploaded. */
export interface AccountUploads extends ArchiveSearchResponse {
  account: {
    /** As in the address of the profile, such as `@jason_scott`. */
    id: string;
    name: string;
    since?: string;
  };
  /** How many uploads of each media type fit the request. */
  counts: Record<string, number>;
}

export interface Profile {
  name: string;
  /** For an account, its name in the address of the profile, such as `@jason_scott`. */
  searchIdentifier: string;
  type: 'uploader' | 'creator';
  /** Confirmed against an uploader field, not a match by display name. */
  exactUploader?: boolean;
  curatedData?: Uploader;
}

/** What the page of the own account offers in place of the way back. */
export interface OwnAccountActions {
  /** After a yes or a change, but not when the page has just been opened. */
  takesFocus: boolean;
  /** Looks for another account. This one stays until then. */
  onChange: () => void;
  onForget: () => void;
}
