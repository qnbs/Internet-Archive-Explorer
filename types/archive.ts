export enum MediaType {
  Audio = 'audio',
  Movies = 'movies',
  Texts = 'texts',
  Image = 'image',
  Software = 'software',
  Collection = 'collection',
  Data = 'data',
  Web = 'web',
}

export interface ArchiveItemSummary {
  identifier: string;
  title: string;
  thumbnail?: string;
  language?: string | string[];
  creator?: string | string[];
  /** When the item was added to the archive, not when the work appeared. */
  publicdate: string;
  /** When the work appeared, if the archive knows it. */
  year?: string;
  mediatype: MediaType;
  uploader?: string;
  collection?: string | string[];
  /** Key words. A search only delivers them if it asks for them. */
  subject?: string | string[];
  'access-restricted-item'?: 'true' | 'false';
  downloads?: number;
  week?: number;
  avg_rating?: number;
  /** The machine on which a program starts in the browser. Missing if there is none. */
  emulator?: string;
  reviewdate?: string;
  reviewtitle?: string;
  reviewbody?: string;
}

export interface ArchiveSearchResponse {
  response: {
    numFound: number;
    start: number;
    docs: ArchiveItemSummary[];
  };
}

export interface ArchiveFile {
  name: string;
  source: string;
  format: string;
  size?: string;
  length?: string;
  track?: string;
  title?: string;
  /** The file from which the archive made this one. */
  original?: string;
  /** Of a picture or film, in pixels. */
  height?: string | number;
  private?: boolean | 'true' | 'false';
}

export interface ArchiveMetadata {
  metadata: {
    identifier: string;
    title: string;
    creator?: string | string[];
    uploader?: string;
    publicdate: string;
    mediatype: MediaType;
    description?: string | string[];
    licenseurl?: string;
    rights?: string;
    /** Year and date of the work. */
    year?: string;
    date?: string;
    language?: string | string[];
    collection?: string | string[];
    subject?: string | string[];
    openlibrary_edition?: string | string[];
    emulator?: string;
    'access-restricted-item'?: 'true' | 'false';
  };
  files: ArchiveFile[];
  reviews?: {
    reviewtitle?: string;
    reviewbody?: string;
    stars?: string;
    reviewdate?: string;
    reviewer?: string;
  }[];
  similars?: {
    [key: string]: {
      count: number;
      items: ArchiveItemSummary[];
    };
  };
}
