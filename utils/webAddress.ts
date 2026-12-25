/**
 * Turns what a person typed into a full address: "example.com" becomes "https://example.com".
 * Returns null if the text does not name a page on the web.
 */
export const toWebAddress = (text: string): string | null => {
  const typed = text.trim();
  const address = /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
  if (/\s/.test(typed)) return null;
  try {
    const { hostname, username } = new URL(address);
    // "mailto:someone@example.com" would otherwise count as a login for example.com.
    const isPage = !username && /[^.]\.[^.\d][^.]+$/.test(hostname);
    return isPage ? address : null;
  } catch {
    return null;
  }
};

/** The Wayback Machine writes the time of a snapshot as "19970126045828", in UTC. */
export const parseSnapshotTime = (timestamp: string): Date => {
  const [year, month, day, hours, minutes, seconds] =
    /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(timestamp)?.slice(1).map(Number) ?? [];
  return new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
};
