import type { Uploader, UploaderCategory } from '@/types';

export const UPLOADER_CATEGORIES: UploaderCategory[] = [
  'archivist',
  'institution',
  'music',
  'community',
  'software',
  'video',
  'history',
];

export const UPLOADER_DATA: Uploader[] = [
  {
    username: 'The Internet Archive',
    searchUploader: 'internetarchive@archive.org',
    screenname: 'internet_archive',
    descriptionKey: 'uploaders:internet_archive.description',
    category: 'institution',
    featured: true,
  },
  {
    username: 'Smithsonian Libraries',
    searchUploader: 'library-webmaster@si.edu',
    screenname: 'smithsonian_libraries',
    descriptionKey: 'uploaders:smithsonian_libraries.description',
    category: 'institution',
    featured: true,
  },
  {
    username: 'Cleveland Museum of Art',
    searchUploader: 'openaccess@clevelandart.org',
    descriptionKey: 'uploaders:cleveland_museum_of_art.description',
    category: 'institution',
    featured: true,
  },
  {
    username: 'Carl Malamud (Public.Resource.Org)',
    searchUploader: 'carl@media.org',
    screenname: 'carl_malamud',
    descriptionKey: 'uploaders:carl_malamud.description',
    category: 'archivist',
    featured: true,
  },
  {
    username: 'Jeff Kaplan',
    searchUploader: 'associate-jeff-kaplan@archive.org',
    screenname: 'jeff_kaplan',
    descriptionKey: 'uploaders:jeff_kaplan.description',
    category: 'software',
    featured: true,
  },
  {
    username: 'Brewster Kahle',
    searchUploader: 'brewster@archive.org',
    screenname: 'brewster',
    descriptionKey: 'uploaders:brewster_kahle.description',
    category: 'archivist',
  },
  {
    username: 'Jason Scott',
    // His account also holds uploads by others, with adult titles among the most viewed.
    searchUploader: 'Jason Scott',
    searchField: 'creator',
    account: 'jscott@archive.org',
    screenname: 'jason_scott',
    descriptionKey: 'uploaders:jason_scott.description',
    category: 'archivist',
  },
  {
    username: 'jakej',
    searchUploader: 'jakej@archive.org',
    screenname: 'jakej',
    descriptionKey: 'uploaders:jakej.description',
    category: 'community',
  },
  {
    username: 'The LEGO Archive',
    searchUploader: 'The LEGO Archive',
    searchField: 'scanner',
    descriptionKey: 'uploaders:lego_archive.description',
    category: 'history',
  },
  {
    username: 'jvaneerden',
    searchUploader: 'jvaneerden@archive.org',
    screenname: 'jvaneerden',
    descriptionKey: 'uploaders:jvaneerden.description',
    category: 'music',
  },
  {
    username: 'LibriVox',
    searchUploader: 'librivox-api@archive.org',
    descriptionKey: 'uploaders:librivox.description',
    category: 'community',
  },
];
