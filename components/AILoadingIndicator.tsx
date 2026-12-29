import type React from 'react';
import { useEffect, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';

type AiWork = 'summary' | 'entities' | 'story' | 'insight' | 'image' | 'collections';

/** Then people wonder whether anything still happens. */
const LONG_WAIT_MS = 12_000;

/** Says what the AI works on. How far it is, nobody knows, so there are no made-up steps. */
export const AILoadingIndicator: React.FC<{ type: AiWork }> = ({ type }) => {
  const { t } = useLanguage();
  const [isLong, setIsLong] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLong(true), LONG_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="status" className="flex items-center gap-3 py-2 text-ink">
      <span
        aria-hidden="true"
        className="h-6 w-6 shrink-0 animate-spin rounded-full border-[3px] border-line border-t-board motion-reduce:animate-none"
      />
      <span>
        {t(`aiTools:working.${type}`)}
        {isLong && <span className="block text-sm text-soft">{t('aiTools:working.long')}</span>}
      </span>
    </div>
  );
};
