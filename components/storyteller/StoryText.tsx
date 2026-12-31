import { Copy } from 'lucide-react';
import type React from 'react';
import { Fragment, useMemo, useRef } from 'react';
import { SourceItemCard } from '@/components/ai-archive/SourceItemCard';
import { ReadAloudBar, ReadAloudButton } from '@/components/reading/ReadAloudBar';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { useSpokenText } from '@/hooks/useSpokenText';
import type { Story } from '@/store/storyteller';

const GAP = '\n\n';

export const StoryText: React.FC<{ story: Story }> = ({ story }) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const textRef = useRef<HTMLDivElement>(null);
  const paragraphs = useMemo(
    () => story.text.split(/\n{2,}/).flatMap((text) => text.trim() || []),
    [story.text],
  );
  const text = useMemo(() => paragraphs.join(GAP), [paragraphs]);
  const spoken = useSpokenText({
    // No find of the archive has such a name.
    id: 'app:story',
    text,
    language: story.language,
    textRef,
  });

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
      {/* Below the header, which stays in place too, and is higher where fingers are used. */}
      <div
        data-covers="top"
        className="sticky top-14 z-10 mt-2 flex flex-wrap items-center border-b border-line bg-page text-sm md:top-[4.5rem] md:[@media(pointer:fine)]:top-[4.25rem]"
      >
        <ReadAloudButton spoken={spoken} />
        <ReadAloudBar spoken={spoken} className="max-w-full grow" />
      </div>
      <div
        ref={textRef}
        lang={story.language}
        className="mt-2 max-w-[66ch] space-y-4 text-[17px] leading-relaxed text-ink [overflow-wrap:anywhere]"
      >
        {paragraphs.map((paragraph, index) => (
          <Fragment key={`${index}-${paragraph.slice(0, 20)}`}>
            <p className="whitespace-pre-line">{paragraph}</p>
            {/* Not to be seen, but the voice counts it. */}
            {GAP}
          </Fragment>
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
