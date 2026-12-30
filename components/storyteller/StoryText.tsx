import { Copy } from 'lucide-react';
import type React from 'react';
import { SourceItemCard } from '@/components/ai-archive/SourceItemCard';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import type { Story } from '@/store/storyteller';

export const StoryText: React.FC<{ story: Story }> = ({ story }) => {
  const { t } = useLanguage();
  const { addToast } = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(story.text);
      addToast(t('storyteller:copied'), 'success');
    } catch {
      addToast(t('storyteller:copyFailed'), 'error');
    }
  };

  return (
    <section>
      <div className="flex border-b-[3px] border-board">
        <LabelHeading>{t('storyteller:story')}</LabelHeading>
      </div>
      <details className="mt-4 text-soft">
        <summary className="min-h-11 cursor-pointer py-2.5 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board">
          {t('storyteller:writtenFrom')}
        </summary>
        <p className="max-w-[66ch] whitespace-pre-wrap border-l-2 border-line pl-4 [overflow-wrap:anywhere]">
          {story.draft}
        </p>
      </details>
      <div className="mt-4 max-w-[66ch] space-y-4 text-[17px] leading-relaxed text-ink [overflow-wrap:anywhere]">
        {story.text
          .split(/\n{2,}/)
          .filter((paragraph) => paragraph.trim())
          .map((paragraph, index) => (
            <p key={`${index}-${paragraph.slice(0, 20)}`} className="whitespace-pre-line">
              {paragraph.trim()}
            </p>
          ))}
      </div>
      {story.finds && story.finds.length > 0 && (
        <div className="mt-6 max-w-[66ch]">
          <h3 className="font-semibold text-ink">{t('storyteller:withFinds')}</h3>
          <p className="text-sm text-soft">{t('storyteller:withFindsHint')}</p>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {story.finds.map((find) => (
              <li key={find.identifier} className="py-1">
                <SourceItemCard source={find} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" onClick={() => void copy()} className={`mt-6 ${SECONDARY_ACTION}`}>
        <Copy className="h-5 w-5" aria-hidden="true" />
        {t('storyteller:copy')}
      </button>
    </section>
  );
};
