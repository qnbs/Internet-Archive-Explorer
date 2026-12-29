import { useQuery } from '@tanstack/react-query';
import { getClosestSnapshot } from '@/services/archiveService';

const HOUR_MS = 60 * 60 * 1000;

/** The time stamp of the saved copy that is closest to `date`, or null if there is none. */
export const useSnapshot = (address: string, date: string, enabled = true) =>
  useQuery({
    queryKey: ['snapshot', address, date],
    queryFn: ({ signal }) => getClosestSnapshot(address, date, { signal }),
    enabled: enabled && address !== '',
    staleTime: HOUR_MS,
  });
