import type { IconName } from '@/components/icons/iconPaths';
import { type AIArchiveEntry, AIGenerationType } from '@/types';

export const ICON_OF_TYPE: Readonly<Record<AIGenerationType, IconName>> = {
  [AIGenerationType.Summary]: 'books',
  [AIGenerationType.Entities]: 'people',
  [AIGenerationType.ImageAnalysis]: 'image',
  [AIGenerationType.DailyInsight]: 'home',
  [AIGenerationType.Story]: 'story',
  [AIGenerationType.Answer]: 'help',
  [AIGenerationType.MagicOrganize]: 'box',
  [AIGenerationType.MoviesInsight]: 'film',
  [AIGenerationType.AudioInsight]: 'audio',
  [AIGenerationType.ImagesInsight]: 'image',
  [AIGenerationType.RecRoomInsight]: 'game',
  [AIGenerationType.LibraryInsight]: 'crate',
};

const TITLE_KEYS: Readonly<Record<string, string>> = {
  people: 'common:people',
  places: 'common:places',
  organizations: 'common:organizations',
  dates: 'common:dates',
  tags: 'favorites:magicOrganize.suggestedTags',
  collections: 'favorites:magicOrganize.suggestedCollections',
};

export interface EntryContent {
  /** Running text, if there is any. */
  text: string;
  lists: { titleKey: string; words: string[] }[];
}

/** Texts, names, picture descriptions and sorting: all of them are a text, lists, or both. */
export const readContent = ({ content, type }: AIArchiveEntry): EntryContent => {
  if (typeof content === 'string') return { text: content, lists: [] };
  const lists = Object.entries(content)
    .filter((part): part is [string, string[]] => Array.isArray(part[1]) && part[1].length > 0)
    .map(([key, words]) => ({
      titleKey:
        type === AIGenerationType.ImageAnalysis ? 'favorites:details.tags' : TITLE_KEYS[key],
      words,
    }));
  return { text: 'description' in content ? content.description : '', lists };
};

const PREVIEW_LENGTH = 200;

/** The beginning of an entry for the list. */
export const previewOf = (entry: AIArchiveEntry): string => {
  const { text, lists } = readContent(entry);
  const preview = text || lists.flatMap(({ words }) => words).join(', ');
  return preview.length > PREVIEW_LENGTH ? `${preview.slice(0, PREVIEW_LENGTH)}…` : preview;
};
