import { useQuery } from '@tanstack/react-query';
import { useAtom, useAtomValue } from 'jotai';
import { useMemo } from 'react';
import { searchArchive } from '@/services/archiveService';
import { libraryItemsAtom } from '@/store/favorites';
import { pickedInterestsAtom } from '@/store/forYou';
import { searchHistoryAtom } from '@/store/search';
import type { LibraryItem } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { chooseInterests, findInterests } from '@/utils/interests';
import { toList } from '@/utils/itemFacts';

/** The newest finds say most, and one request can carry them. */
const MOST_FINDS = 40;
const NO_TOPICS: ReadonlyMap<string, string[]> = new Map();

/** The key words of saved finds. They are not part of what the library keeps. */
const useTopics = (items: readonly LibraryItem[]) => {
  const identifiers = items.slice(0, MOST_FINDS).map(({ identifier }) => identifier);
  const { data, isLoading } = useQuery({
    queryKey: ['topics', identifiers],
    queryFn: async ({ signal }) => {
      const names = identifiers.map((name) => `"${escapeArchiveQueryLiteral(name)}"`);
      const { response } = await searchArchive(
        `identifier:(${names.join(' OR ')})`,
        1,
        [],
        ['identifier', 'subject'],
        MOST_FINDS,
        { signal },
      );
      return new Map(response.docs.map((find) => [find.identifier, toList(find.subject)]));
    },
    // One find has no key words in common with others.
    enabled: identifiers.length > 1,
    staleTime: Number.POSITIVE_INFINITY,
  });
  return { topics: data ?? NO_TOPICS, isLoading };
};

/** What to suggest finds for: worked out from the library, changed by whoever uses it. */
export const useInterests = () => {
  const library = useAtomValue(libraryItemsAtom);
  const [lastSearch] = useAtomValue(searchHistoryAtom);
  const [picked, setPicked] = useAtom(pickedInterestsAtom);
  const items = useMemo(
    () => Object.values(library).sort((a, b) => b.addedAt - a.addedAt),
    [library],
  );
  const { topics, isLoading } = useTopics(items);
  const interests = useMemo(
    () => findInterests(items, topics, lastSearch),
    [items, topics, lastSearch],
  );
  const chosen = new Set(picked ?? chooseInterests(interests));
  return {
    interests,
    chosen,
    isLoading,
    isOwnChoice: picked !== null,
    toggle: (key: string) => {
      const next = new Set(chosen);
      if (!next.delete(key)) next.add(key);
      // Keys of finds that are gone would only pile up.
      setPicked(interests.map((interest) => interest.key).filter((known) => next.has(known)));
    },
    letAppChoose: () => setPicked(null),
  };
};
