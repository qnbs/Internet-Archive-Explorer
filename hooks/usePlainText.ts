import { useQuery } from '@tanstack/react-query';
import { getItemPlainText } from '@/services/archiveService';

/** The text of a book, for its details and for the book reader. The Scriptorium loads its own. */
export const usePlainText = (identifier: string, isWanted = true) =>
  useQuery({
    queryKey: ['plaintext', identifier],
    queryFn: ({ signal }) => getItemPlainText(identifier, { signal }),
    enabled: isWanted,
  });
