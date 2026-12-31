export function importersOf(
  sources: ReadonlyMap<string, string>,
  others?: Iterable<string>,
): Map<string, Set<string>>;
export function reachedFrom(
  changed: Iterable<string>,
  importers: ReadonlyMap<string, ReadonlySet<string>>,
): Set<string>;
