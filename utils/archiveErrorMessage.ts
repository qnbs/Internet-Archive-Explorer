type TranslateFn = (key: string) => string;

/** What went wrong at the Internet Archive, in the language of the app. Never shows raw texts. */
export const formatArchiveError = (error: unknown, t: TranslateFn): string => {
  const key = error instanceof Error && 'i18nKey' in error ? error.i18nKey : undefined;
  if (typeof key === 'string') return t(key);
  return t(navigator.onLine ? 'common:error' : 'common:offline.message');
};
