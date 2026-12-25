import React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { sanitizeHtml } from '@/utils/sanitizer';

interface ItemDetailDescriptionTabProps {
  description: string | string[] | undefined;
}

export const ItemDetailDescriptionTab: React.FC<ItemDetailDescriptionTabProps> = ({
  description,
}) => {
  const { t } = useLanguage();

  if (!description) {
    return <p className="text-soft">{t('common:noDescription')}</p>;
  }

  const descriptionText = (
    Array.isArray(description) ? description.join('\n') : description
  ).replace(/<br\s*\/?>/gi, '\n');

  const paragraphs = descriptionText
    .split(/\n\s*\n*/g)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  return (
    <div className="max-w-[68ch] space-y-3 leading-relaxed [overflow-wrap:anywhere] [&_a]:text-link [&_a]:underline">
      {paragraphs.map((p, index) => (
        <p key={index} dangerouslySetInnerHTML={{ __html: sanitizeHtml(p) }} />
      ))}
    </div>
  );
};
