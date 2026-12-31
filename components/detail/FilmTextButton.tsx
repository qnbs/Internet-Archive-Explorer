import { ChevronDown, TextSearch } from 'lucide-react';
import type React from 'react';
import { useCallback, useId, useState } from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useLanguage } from '@/hooks/useLanguage';
import { loadAreaTexts } from '@/store/i18n';
import type { FilmText, FilmTextProps } from './FilmText';

/** Without `loadPart`: loading the page again would end the film. */
const usePanel = () => {
  const [Panel, setPanel] = useState<typeof FilmText>();
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const load = useCallback(async () => {
    setState('loading');
    try {
      const [part] = await Promise.all([import('./FilmText'), loadAreaTexts('recordingText')]);
      setPanel(() => part.FilmText);
      setState('idle');
    } catch {
      setState('failed');
    }
  }, []);
  return { Panel, state, load };
};

/** Opens the text of the film below it. Nothing of that is loaded before. */
const Opener: React.FC<FilmTextProps> = (props) => {
  const { t } = useLanguage();
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const { Panel, state, load } = usePanel();
  const toggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen && !Panel) void load();
  };
  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        className={`${SECONDARY_ACTION} group self-start`}
      >
        <TextSearch className="h-5 w-5" aria-hidden="true" />
        {t('modals:details.filmText')}
        <ChevronDown
          className="h-5 w-5 transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </button>
      {isOpen && (
        <section id={id} aria-label={t('modals:details.filmText')} aria-busy={state === 'loading'}>
          {Panel && <Panel {...props} />}
          {!Panel &&
            state !== 'idle' &&
            (state === 'failed' ? (
              <LoadFailed
                isCompact
                headingLevel={3}
                message={t('modals:details.filmTextFailed')}
                isRetrying={false}
                onRetry={() => void load()}
              />
            ) : (
              <p role="status">{t('common:loading')}</p>
            ))}
        </section>
      )}
    </>
  );
};

type FilmTextButtonProps = Omit<FilmTextProps, 'screen'> & { screen: HTMLVideoElement | null };

/** Only if the film has a text. */
export const FilmTextButton: React.FC<FilmTextButtonProps> = ({ screen, ...film }) =>
  screen && film.files.length > 0 ? <Opener screen={screen} {...film} /> : null;
