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
    searchUploader: 'The Internet Archive',
    searchField: 'creator',
    descriptionKey: 'uploaders:internet_archive.description',
    category: 'institution',
    featured: true,
  },
  {
    username: 'Smithsonian Libraries',
    searchUploader: 'library-webmaster@si.edu',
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
    descriptionKey: 'uploaders:carl_malamud.description',
    category: 'archivist',
    featured: true,
  },
  {
    username: 'Jeff Kaplan',
    searchUploader: '@jeff_kaplan',
    descriptionKey: 'uploaders:jeff_kaplan.description',
    category: 'archivist',
    featured: true,
  },
  {
    username: 'Brewster Kahle',
    searchUploader: '@brewster',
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
    searchUploader: '@jakej',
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
    username: 'Archivo Nacional Aruba',
    searchUploader: '@jvaneerden',
    descriptionKey: 'uploaders:archivo_nacional_aruba.description',
    category: 'history',
  },
  {
    username: 'LibriVox',
    searchUploader: 'librivoxaudio',
    searchField: 'collection',
    descriptionKey: 'uploaders:librivox.description',
    category: 'community',
  },
];
