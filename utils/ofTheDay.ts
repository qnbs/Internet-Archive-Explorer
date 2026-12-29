const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** One entry all day long, the same for everybody. Each one comes up before any comes up again. */
export const ofTheDay = <Entry>(entries: readonly Entry[], today: Date): Entry => {
  // Counts calendar days, so that the clock change in spring and autumn makes no difference.
  const day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / DAY_IN_MS;
  return entries[day % entries.length];
};
