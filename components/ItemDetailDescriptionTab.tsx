import type React from 'react';
import { useMemo } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { descriptionHtml } from '@/utils/descriptionHtml';

interface ItemDetailDescriptionTabProps {
  description: string | string[] | undefined;
}

export const ItemDetailDescriptionTab: React.FC<ItemDetailDescriptionTabProps> = ({
  description,
}) => {
  const { t } = useLanguage();
  const html = useMemo(() => descriptionHtml(description), [description]);

  if (!html) return <p className="text-soft">{t('common:noDescription')}</p>;
  return (
    <div
      className="max-w-[68ch] space-y-3 leading-relaxed [overflow-wrap:anywhere] [&_a]:text-link [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-6 [&_:is(h3,h4,h5,h6)]:font-bold [&_pre]:whitespace-pre-wrap [&_table]:!w-auto [&_p+*]:mt-3 [&_ul]:list-disc [&_ul]:pl-6"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
