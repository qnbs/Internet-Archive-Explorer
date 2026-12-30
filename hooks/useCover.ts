import { type SyntheticEvent, useState } from 'react';
import { coverAddresses, isArchiveTemple } from '@/utils/imageUtils';

/** What an `img` needs to show the cover of a find, or null if the archive has none. */
export const useCover = (identifier: string, addresses = coverAddresses(identifier)) => {
  const [failed, setFailed] = useState({ identifier, count: 0 });
  // The same place can show another find later, and that one starts from the beginning.
  const count = failed.identifier === identifier ? failed.count : 0;
  const address = addresses[count];
  if (!address || !identifier) return null;
  return {
    ...address,
    onError: () => setFailed({ identifier, count: count + 1 }),
    onLoad: ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
      if (isArchiveTemple(currentTarget)) setFailed({ identifier, count: addresses.length });
    },
  };
};
