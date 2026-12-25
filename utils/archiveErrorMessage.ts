type TranslateFn = (key: string) => string;

/** What went wrong at the Internet Archive, in the language of the app. Never shows raw texts. */
export const formatArchiveError = (error: unknown, t: TranslateFn): string => {
  if (!navigator.onLine) return t('common:offline.message');
  const key = error instanceof Error && 'i18nKey' in error ? error.i18nKey : undefined;
  return t(typeof key === 'string' ? key : 'common:error');
};
