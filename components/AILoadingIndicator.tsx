import type React from 'react';
import { useEffect, useState } from 'react';
import { Reels } from '@/components/ui/Reels';
import { useLanguage } from '@/hooks/useLanguage';

export type AiWork =
  | 'summary'
  | 'entities'
  | 'story'
  | 'insight'
  | 'games'
  | 'image'
  | 'collections'
  | 'answer';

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
      <Reels className="w-9" />
      <span>
        {t(`aiTools:working.${type}`)}
        {isLong && <span className="block text-sm text-soft">{t('aiTools:working.long')}</span>}
      </span>
    </div>
  );
};
