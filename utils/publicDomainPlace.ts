/**
 * On the start page through January 2027, afterwards for good with the books. Nothing before the
 * day, because until then the works are not free everywhere. Kept apart from the list of works, so
 * that the start page does not carry it the rest of the year.
 */
export const placeOfPublicDomainDay = (today: Date): 'start' | 'books' | null => {
  if (today < new Date(2027, 0, 1)) return null;
  return today < new Date(2027, 1, 1) ? 'start' : 'books';
};
