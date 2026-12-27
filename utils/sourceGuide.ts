import type { ArchiveItemSummary } from '@/types';
import { foldLanguage } from '@/utils/itemLanguages';

export const SECTIONS = ['texts', 'movies', 'audio', 'image', 'software'] as const;
export type Section = (typeof SECTIONS)[number];

export interface Source {
  id: string;
  media: Section;
  title: string;
}

/** Verified collection identifiers across all five media families (probed live against archive.org). */
export const SOURCES: readonly Source[] = [
  // Books and texts (17)
  { id: 'gutenberg', media: 'texts', title: 'Project Gutenberg' },
  { id: 'biodiversity', media: 'texts', title: 'Biodiversity Heritage Library' },
  { id: 'library_of_congress', media: 'texts', title: 'Library of Congress' },
  { id: 'iacl', media: 'texts', title: 'Children’s Literature' },
  { id: 'europeanlibraries', media: 'texts', title: 'European Libraries' },
  { id: 'smithsonian', media: 'texts', title: 'Smithsonian Libraries' },
  { id: 'wellcomelibrary', media: 'texts', title: 'Wellcome Collection' },
  { id: 'medicalheritagelibrary', media: 'texts', title: 'Medical Heritage Library' },
  { id: 'getty', media: 'texts', title: 'Getty Research Institute' },
  { id: 'cornell', media: 'texts', title: 'Cornell University Library' },
  { id: 'toronto', media: 'texts', title: 'University of Toronto Libraries' },
  { id: 'americana', media: 'texts', title: 'American Libraries' },
  { id: 'digitallibraryindia', media: 'texts', title: 'Digital Library of India' },
  { id: 'nationallibraryofscotland', media: 'texts', title: 'National Library of Scotland' },
  { id: 'newspapers', media: 'texts', title: 'Historical Newspapers' },
  { id: 'computermagazines', media: 'texts', title: 'Computer Magazine Archives' },
  { id: 'folkscanomy_culinary', media: 'texts', title: 'Historic Cookbooks' },
  // Film and video (14)
  { id: 'prelinger', media: 'movies', title: 'Prelinger Archives' },
  { id: 'Film_Noir', media: 'movies', title: 'Film noir' },
  { id: 'SciFi_Horror', media: 'movies', title: 'Science fiction & horror' },
  { id: 'Comedy_Films', media: 'movies', title: 'Comedy' },
  { id: 'silent_films', media: 'movies', title: 'Silent films' },
  { id: 'animationandcartoons', media: 'movies', title: 'Animation' },
  { id: 'feature_films', media: 'movies', title: 'Feature films' },
  { id: 'short_films', media: 'movies', title: 'Short films' },
  { id: 'newsandpublicaffairs', media: 'movies', title: 'News & Public Affairs' },
  { id: 'computerchronicles', media: 'movies', title: 'The Computer Chronicles' },
  { id: 'artsandmusicvideos', media: 'movies', title: 'Arts & Music Videos' },
  { id: 'classic_tv_commercials', media: 'movies', title: 'Classic TV Commercials' },
  { id: 'democracy_now_vid', media: 'movies', title: 'Democracy Now!' },
  { id: 'home_movies', media: 'movies', title: 'Home Movies' },
  // Music and radio (17)
  { id: 'etree', media: 'audio', title: 'Live Music Archive' },
  { id: 'GratefulDead', media: 'audio', title: 'Grateful Dead' },
  { id: 'librivoxaudio', media: 'audio', title: 'LibriVox' },
  { id: 'oldtimeradio', media: 'audio', title: 'Old Time Radio' },
  { id: 'georgeblood', media: 'audio', title: 'Great 78 Project' },
  { id: '78rpm', media: 'audio', title: '78rpm Records' },
  { id: 'podcasts', media: 'audio', title: 'Podcasts' },
  { id: 'archiveofcontemporarymusic', media: 'audio', title: 'Archive of Contemporary Music' },
  { id: 'hiphopmixtapes', media: 'audio', title: 'Hip-hop mixtapes' },
  { id: 'vaporwave', media: 'audio', title: 'Vaporwave' },
  { id: 'radioprograms', media: 'audio', title: 'Radio programs' },
  { id: 'airchecks', media: 'audio', title: 'Airchecks' },
  { id: 'nasaaudiocollection', media: 'audio', title: 'NASA Audio Collection' },
  { id: 'freemusicarchive', media: 'audio', title: 'Free Music Archive' },
  { id: 'netlabels', media: 'audio', title: 'Netlabels' },
  { id: 'audio_foreign', media: 'audio', title: 'Non-English Audio' },
  { id: 'audio_poetry', media: 'audio', title: 'Poetry Recordings' },
  // Images and museums (6)
  {
    id: 'metropolitanmuseumofart-gallery',
    media: 'image',
    title: 'The Metropolitan Museum of Art',
  },
  { id: 'clevelandart', media: 'image', title: 'Cleveland Museum of Art' },
  { id: 'nasa', media: 'image', title: 'NASA' },
  { id: 'brooklynmuseum', media: 'image', title: 'Brooklyn Museum' },
  { id: 'flickrcommons', media: 'image', title: 'Flickr Commons' },
  { id: 'maps_usgs', media: 'image', title: 'USGS Historical Maps' },
  // Software and games (13)
  { id: 'softwarelibrary_msdos_games', media: 'software', title: 'MS-DOS' },
  { id: 'internetarcade', media: 'software', title: 'Internet Arcade' },
  { id: 'consolelivingroom', media: 'software', title: 'Console Living Room' },
  { id: 'softwarelibrary_apple_games', media: 'software', title: 'Apple II' },
  { id: 'softwarelibrary_apple2gs_games', media: 'software', title: 'Apple IIGS' },
  { id: 'softwarelibrary_c64_games', media: 'software', title: 'Commodore 64' },
  { id: 'zx_spectrum_library_games', media: 'software', title: 'ZX Spectrum' },
  { id: 'softwarelibrary_amiga', media: 'software', title: 'Commodore Amiga' },
  { id: 'softwarelibrary_mac', media: 'software', title: 'Classic Macintosh' },
  { id: 'softwarelibrary_atari', media: 'software', title: 'Atari Software' },
  { id: 'softwarelibrary_win3_games', media: 'software', title: 'Windows 3.x' },
  { id: 'classicpcgames', media: 'software', title: 'Classic PC Games' },
  { id: 'open_source_software', media: 'software', title: 'Open Source Software' },
];

export const fold = foldLanguage;

export const matchesWords = (query: string, fields: string[]) => {
  const haystack = fold(fields.join(' '));
  return fold(query)
    .split(/\s+/)
    .every((part) => haystack.includes(part));
};

/** A sample demonstrates contribution to this collection, never ownership of it. */
export const distinctContributions = (items: readonly ArchiveItemSummary[]) => {
  const seen = new Set<string>();
  const ids = new Set<string>();
  return items.filter(({ identifier, uploader }) => {
    if (!uploader?.trim()) return false;
    if (seen.has(uploader) || ids.has(identifier)) return false;
    seen.add(uploader);
    ids.add(identifier);
    return true;
  });
};

export function sampleQuery(source: Source) {
  const media = source.media === 'audio' ? '(audio OR etree)' : source.media;
  return `collection:"${source.id}" AND mediatype:${media}`;
}
