import { useQuery } from '@tanstack/react-query';
import { getItemPlainText } from '@/services/archiveService';

/** The text of a book. Every place that asks for it shares one answer. */
export const usePlainText = (identifier: string, isWanted = true) =>
  useQuery({
    queryKey: ['plaintext', identifier],
    queryFn: ({ signal }) => getItemPlainText(identifier, { signal }),
    enabled: isWanted,
  });
