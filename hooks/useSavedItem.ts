import { useAtomValue, useSetAtom } from 'jotai';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import {
  addLibraryItemAtom,
  libraryItemIdentifiersAtom,
  removeLibraryItemAtom,
} from '@/store/favorites';
import type { ArchiveItemSummary } from '@/types';

/** Whether a find is in the library, and a function that puts it there or takes it out. */
export const useSavedItem = (item: ArchiveItemSummary) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const isSaved = useAtomValue(libraryItemIdentifiersAtom).has(item.identifier);
  const add = useSetAtom(addLibraryItemAtom);
  const remove = useSetAtom(removeLibraryItemAtom);

  const toggleSaved = () => {
    if (isSaved) {
      remove(item.identifier);
      addToast(t('favorites:removed'), 'info');
    } else {
      add(item);
      addToast(t('favorites:added'), 'success');
    }
  };

  return { isSaved, toggleSaved };
};
