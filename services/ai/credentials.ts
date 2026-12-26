export let generation = new AbortController();

/** Invalidate pending and in-flight work, even if a user switches away and back. */
export function invalidateAiSession() {
  const previous = generation;
  generation = new AbortController();
  previous.abort();
}
