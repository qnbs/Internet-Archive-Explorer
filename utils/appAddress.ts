import type { ModalState } from '@/store/app';
import type { Facets, Profile, View } from '@/types';
import { readProfile, writeProfile } from '@/utils/profileAddress';
import { readSearch, searchPart, writeSearch } from '@/utils/searchAddress';

/** What the reader sees below the dialogs. */
export interface Page {
  view: View;
  query: string;
  facets: Facets;
  isBrowsingAll: boolean;
  profile: Profile | null;
}

/** An order alone is no search: all finds can be shown in any order. */
const namesFinds = (params: URLSearchParams): boolean => {
  const search = new URLSearchParams(searchPart(params));
  search.delete('sort');
  return search.toString() !== '';
};

/** Writes the page into the address and leaves the parameters of others alone. */
export const writePage = (params: URLSearchParams, page: Page, defaultView: View): void => {
  const isDiscover = page.view === 'explore';
  // Without a name the address means Discover, but only if nobody chose another start.
  if (isDiscover && defaultView === 'explore') params.delete('view');
  else params.set('view', page.view);

  // The other areas do not show the search, so it only counts once Discover is open.
  if (isDiscover) writeSearch(params, page.query, page.facets);
  const isBrowsingAll = isDiscover && page.isBrowsingAll && !namesFinds(params);
  if (isBrowsingAll) params.set('browse', 'all');
  else params.delete('browse');
  writeProfile(params, page.profile);
};

/** `named` is what `?view=` says, whether or not there is such an area. */
export const readPage = (params: URLSearchParams) => {
  const isBrowsingAll = params.get('browse') === 'all';
  return {
    ...readSearch(params),
    isBrowsingAll,
    named: params.get('view'),
    profile: readProfile(params),
    hasSearch: isBrowsingAll || searchPart(params) !== '',
  };
};

/** Two steps with the same key show the same page. */
export const pageKey = (params: URLSearchParams, { view, profile }: Page): string => {
  const key = new URLSearchParams(searchPart(params));
  key.set('view', view);
  if (params.has('browse')) key.set('browse', 'all');
  if (profile) key.set('profile', `${profile.type}:${profile.searchIdentifier}`);
  return key.toString();
};

/** Whether two pages differ only in the words of the search. */
export const differOnlyInWords = (one: string, other: string): boolean => {
  const withoutWords = (key: string) => {
    const params = new URLSearchParams(key);
    params.delete('q');
    params.delete('browse');
    return params.toString();
  };
  return one !== other && withoutWords(one) === withoutWords(other);
};

const ITEM_DIALOGS = new Set<string>(['itemDetail', 'imageDetail', 'emulator', 'bookReader']);
const SIMPLE_DIALOGS = new Set<string>(['commandPalette', 'pwaInstall']);

export const isSimpleDialog = (dialog: string): boolean => SIMPLE_DIALOGS.has(dialog);

/** Only these can be opened again from a link or by going forward. */
export const isLinkable = (dialog: string): boolean =>
  isSimpleDialog(dialog) || ITEM_DIALOGS.has(dialog.split(':')[0]);

/** Such as `itemDetail:<identifier>`. */
export const dialogName = (modal: ModalState): string | null => {
  if (modal.type === 'none') return null;
  const isAboutItem = 'item' in modal && ITEM_DIALOGS.has(modal.type);
  return isAboutItem ? `${modal.type}:${modal.item.identifier}` : modal.type;
};

/** The parts of a dialog about a find. */
export const splitDialog = (dialog: string): { type: string; id: string } => {
  const [type, ...id] = dialog.split(':');
  return { type, id: id.join(':') };
};

export const readDialog = (params: URLSearchParams): string | null => {
  const type = params.get('modal') ?? '';
  const id = params.get('id');
  if (isSimpleDialog(type)) return type;
  return ITEM_DIALOGS.has(type) && id ? `${type}:${id}` : null;
};

export const writeDialog = (params: URLSearchParams, dialog: string | null): void => {
  params.delete('modal');
  params.delete('id');
  if (!dialog || !isLinkable(dialog)) return;
  const { type, id } = splitDialog(dialog);
  params.set('modal', type);
  if (id) params.set('id', id);
};
