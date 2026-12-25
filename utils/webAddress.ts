const ORIGIN = /^https?:\/\/[^/?#\\]*/i;

/**
 * Turns what a person typed into a full address: "example.com" becomes "https://example.com".
 * Protocol and host are written in small letters, so that the same page is stored only once.
 * Returns null if the text does not name a page on the web.
 */
export const toWebAddress = (text: string): string | null => {
  const typed = text.trim();
  const address = /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
  if (/\s/.test(typed)) return null;
  const typedHost = /^https?:\/\/([^/:?#\\]*)/i.exec(address)?.[1].replace(/\.$/, '');
  try {
    const { hostname, username, password } = new URL(address);
    // "mailto:someone@example.com" would otherwise count as a login for example.com.
    const isDomain = /[^.]\.[^.\d][^.]+\.?$/.test(hostname);
    // The browser completes "1.5" to "1.0.0.5", so the address must have been typed in full.
    const isIpv4 = /^(\d+\.){3}\d+$/.test(hostname) && typedHost === hostname;
    const isIpv6 = hostname.startsWith('[');
    return !username && !password && (isDomain || isIpv4 || isIpv6)
      ? address.replace(ORIGIN, (origin) => origin.toLowerCase())
      : null;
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
