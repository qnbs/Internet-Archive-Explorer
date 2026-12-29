import { useSetAtom } from 'jotai';
import { ChevronDown, ExternalLink } from 'lucide-react';
import type React from 'react';
import { findArea } from '@/components/navigation/areas';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import { type SettingsSection, settingsFocusSectionAtom } from '@/store/settingsNavigation';
import type { View } from '@/types';
import { HELP_LINKS, type HelpLink, type HelpQuestion } from '@/utils/helpTopics';
import { matchesWords } from '@/utils/sourceGuide';
import { HelpAnswer, Marked } from './HelpAnswer';

const OutsideLink: React.FC<{ id: HelpLink }> = ({ id }) => {
  const { t } = useLanguage();
  return (
    <a
      href={HELP_LINKS[id]}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-2 font-semibold text-link underline underline-offset-4"
    >
      {t(`help:links.${id}`)}
      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
    </a>
  );
};

interface AreaButtonProps {
  view: View;
  section?: SettingsSection;
}

const AreaButton: React.FC<AreaButtonProps> = ({ view, section }) => {
  const { t } = useLanguage();
  const { navigateTo } = useNavigation();
  const askForSection = useSetAtom(settingsFocusSectionAtom);
  const area = findArea(view);
  if (!area) return null;
  const go = () => {
    if (section) askForSection(section);
    navigateTo(view);
  };
  return (
    <button type="button" onClick={go} className={SECONDARY_ACTION}>
      {t('help:goTo', { name: t(`sideMenu:${area.label}`) })}
    </button>
  );
};

interface QuestionProps {
  question: HelpQuestion;
  query: string;
}

const Question: React.FC<QuestionProps> = ({
  question: { id, view, section, links = [] },
  query,
}) => {
  const { t } = useLanguage();
  const title = t(`help:questions.${id}`);
  // What was found must be in sight, so an answer opens if the question alone does not show it.
  const isFoundInside = query.trim() !== '' && !matchesWords(query.trim(), [title]);
  return (
    <details open={isFoundInside} className="group border-b border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold text-ink hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board [&::-webkit-details-marker]:hidden">
        <h3 className="font-sans text-base font-semibold">
          <Marked text={title} query={query} />
        </h3>
        <ChevronDown
          className="h-5 w-5 shrink-0 text-link transition-transform duration-100 group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <div className="max-w-prose space-y-3 pb-5 leading-relaxed text-ink">
        <HelpAnswer text={t(`help:answers.${id}`)} query={query} />
        {(view || links.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {view && <AreaButton view={view} section={section} />}
            {links.map((link) => (
              <OutsideLink key={link} id={link} />
            ))}
          </div>
        )}
      </div>
    </details>
  );
};

interface HelpQuestionsProps {
  questions: readonly HelpQuestion[];
  query: string;
}

export const HelpQuestions: React.FC<HelpQuestionsProps> = ({ questions, query }) => (
  <div>
    {questions.map((question) => (
      // A new search decides anew which answers are open.
      <Question key={`${question.id} ${query.trim()}`} question={question} query={query} />
    ))}
  </div>
);
