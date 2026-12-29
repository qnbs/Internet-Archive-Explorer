import type React from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import type { useFoundNames, useSummary } from '@/hooks/useTextAnalysis';
import { AiTask } from './AiTask';

export const Summary: React.FC<{ analysis: ReturnType<typeof useSummary> }> = ({ analysis }) => {
  const { t } = useLanguage();
  const { content, isTooShort, isPending, failure, start, cancel } = analysis;
  if (isTooShort) return <p className="text-soft">{t('aiTools:summary.tooShort')}</p>;
  return (
    <AiTask
      work="summary"
      hint={t('aiTools:summary.hint')}
      startLabel={t('aiTools:summary.start')}
      againLabel={t('aiTools:summary.again')}
      isPending={isPending}
      failure={failure}
      onStart={start}
      onCancel={cancel}
    >
      {content && (
        <p className="max-w-[70ch] whitespace-pre-wrap leading-relaxed text-ink [overflow-wrap:anywhere]">
          {content}
        </p>
      )}
    </AiTask>
  );
};

const GROUPS = ['people', 'places', 'organizations', 'dates'] as const;

interface FoundNamesProps {
  analysis: ReturnType<typeof useFoundNames>;
  /** Called when a name leads to the search, e.g. to close the surrounding dialog. */
  onLeave?: () => void;
}

/** Who and what a text is about. Every name leads to more finds. */
export const FoundNames: React.FC<FoundNamesProps> = ({ analysis, onLeave }) => {
  const { t } = useLanguage();
  const searchAndGo = useSearchAndGo();
  const { content, isPending, failure, start, cancel } = analysis;
  const groups = GROUPS.map((group) => ({ group, names: [...new Set(content?.[group])] })).filter(
    ({ names }) => names.length > 0,
  );

  const search = (name: string) => {
    searchAndGo(`"${name.replace(/"/g, '')}"`);
    onLeave?.();
  };

  const answer =
    groups.length > 0 ? (
      <dl className="divide-y divide-line">
        {groups.map(({ group, names }) => (
          <div key={group} className="flex flex-wrap gap-x-4 gap-y-2 py-3 first:pt-0">
            <dt className="w-32 pt-2.5 font-bold text-ink">{t(`common:${group}`)}</dt>
            <dd className="flex min-w-0 flex-1 basis-60 flex-wrap gap-2">
              {names.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => search(name)}
                  className={`${SECONDARY_ACTION} min-w-11 max-w-full text-left [overflow-wrap:anywhere]`}
                >
                  {name}
                </button>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    ) : (
      <p className="text-soft">{t('aiTools:names.none')}</p>
    );

  return (
    <AiTask
      work="entities"
      hint={t('aiTools:names.hint')}
      startLabel={t('aiTools:names.start')}
      againLabel={t('aiTools:names.again')}
      isPending={isPending}
      failure={failure}
      onStart={start}
      onCancel={cancel}
    >
      {content && answer}
    </AiTask>
  );
};
