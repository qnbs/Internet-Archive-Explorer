import type React from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveMetadata } from '@/types';
import { creditFor, type RightsNote, rightsOf } from '@/utils/imageCredit';

/** In the words of the source, because the app cannot judge them. */
const Rights: React.FC<RightsNote> = ({ text, href }) => {
  const { t } = useLanguage();
  return (
    <div className="[overflow-wrap:anywhere]">
      <p className="text-soft">{t('imagesHub:credit.rights')}</p>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
        >
          {text}
        </a>
      ) : (
        <p>{text}</p>
      )}
    </div>
  );
};

/** Whether a picture may be used, and the line that belongs below it. */
export const ImageCredit: React.FC<{ record: ArchiveMetadata }> = ({ record }) => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const rights = rightsOf(record.metadata);
  const credit = creditFor(record);
  const isOpen = Boolean(record.metadata.licenseurl || rights);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(credit);
      addToast(t('imagesHub:credit.copied'), 'success');
    } catch {
      addToast(t('imagesHub:credit.copyFailed'), 'error');
    }
  };

  return (
    <section className="space-y-3 border-t border-line pt-4">
      <h3 className="font-bold">{t('imagesHub:credit.title')}</h3>
      <p className="select-all [overflow-wrap:anywhere]">{credit}</p>
      {rights && <Rights {...rights} />}
      {!isOpen && <p className="text-soft">{t('imagesHub:credit.unknown')}</p>}
      <button type="button" onClick={() => void copy()} className={SECONDARY_ACTION}>
        {t('imagesHub:credit.copy')}
      </button>
    </section>
  );
};
