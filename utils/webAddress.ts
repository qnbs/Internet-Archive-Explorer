/** Whether the text names a page on the web, with or without "https://" in front. */
export const isWebAddress = (text: string): boolean => {
  const address = text.trim();
  if (/\s/.test(address)) return false;
  try {
    const { protocol, hostname } = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(address) ? address : `https://${address}`,
    );
    return /^https?:$/.test(protocol) && /[^.]\.[^.\d][^.]+$/.test(hostname);
  } catch {
    return false;
  }
};

/** The Wayback Machine writes the time of a snapshot as "19970126045828", in UTC. */
export const parseSnapshotTime = (timestamp: string): Date => {
  const [year, month, day, hours, minutes, seconds] =
    /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(timestamp)?.slice(1).map(Number) ?? [];
  return new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
};
