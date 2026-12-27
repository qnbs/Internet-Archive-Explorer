import { useLanguage } from '@/hooks/useLanguage';
import { itemLanguageValues, nameOfLanguage } from '@/utils/itemLanguages';

export function ItemLanguages({
  value,
  className = 'block truncate text-sm text-soft',
}: {
  value?: string | string[];
  className?: string;
}) {
  const { language, t } = useLanguage();
  const values = itemLanguageValues(value);
  if (!values.length) return null;
  const labels = values.map((entry) => nameOfLanguage(entry, language));
  return (
    <span className={className} title={labels.join(' · ')}>
      <span className="sr-only">{t('modals:details.language')} </span>
      <bdi>{labels[0]}</bdi>
      {labels.length > 1 && (
        <>
          <span aria-hidden> +{labels.length - 1}</span>
          <span className="sr-only"> {labels.slice(1).join(' · ')}</span>
        </>
      )}
    </span>
  );
}
