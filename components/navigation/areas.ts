import type { IconName } from '@/components/icons/iconPaths';
import type { View } from '@/types';

export interface Area {
  view: View;
  icon: IconName;
  /** Key in the `sideMenu` texts. */
  label: string;
}

export interface AreaGroup {
  id: 'start' | 'shelves' | 'yours' | 'more';
  areas: readonly Area[];
}

/** Every area of the app, in the order of the menu. Each one must be listed exactly once. */
export const AREA_GROUPS: readonly AreaGroup[] = [
  {
    id: 'start',
    areas: [
      { view: 'explore', icon: 'home', label: 'explore' },
      { view: 'forYou', icon: 'forYou', label: 'forYou' },
    ],
  },
  {
    id: 'shelves',
    areas: [
      { view: 'movies', icon: 'film', label: 'videothek' },
      { view: 'audio', icon: 'audio', label: 'audiothek' },
      { view: 'recroom', icon: 'game', label: 'recRoom' },
      { view: 'books', icon: 'books', label: 'books' },
      { view: 'image', icon: 'image', label: 'imagesHub' },
      { view: 'webArchive', icon: 'web', label: 'webArchive' },
    ],
  },
  {
    id: 'yours',
    areas: [
      { view: 'library', icon: 'crate', label: 'library' },
      { view: 'scriptorium', icon: 'scriptorium', label: 'scriptorium' },
      { view: 'myArchive', icon: 'box', label: 'myArchive' },
      { view: 'aiArchive', icon: 'aiArchive', label: 'aiArchive' },
    ],
  },
  {
    id: 'more',
    areas: [
      { view: 'storyteller', icon: 'story', label: 'storyteller' },
      { view: 'uploaderHub', icon: 'people', label: 'uploaderHub' },
      { view: 'settings', icon: 'settings', label: 'settings' },
      { view: 'help', icon: 'help', label: 'help' },
    ],
  },
];

const allAreas = AREA_GROUPS.flatMap(({ areas }) => areas);

export const findArea = (view: View) => allAreas.find((area) => area.view === view);

const BOTTOM_BAR: readonly View[] = ['explore', 'movies', 'audio', 'recroom', 'library'];

/** The areas at the bottom of the phone screen; all others are in the menu. */
export const BOTTOM_AREAS = BOTTOM_BAR.flatMap((view) =>
  allAreas.filter((area) => area.view === view),
);
