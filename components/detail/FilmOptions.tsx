import type React from 'react';
import { useId } from 'react';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { useSubtitles } from '@/hooks/useSubtitles';
import { formatBytes } from '@/utils/formatter';
import { nameOfLanguage } from '@/utils/itemLanguages';
import type { FilmPart, FilmVersion } from '@/utils/mediaUtils';
import type { SubtitleFile } from '@/utils/subtitles';

/** "German, created automatically", or as much of it as the name of the file says. */
export const useSubtitleLabel = () => {
  const { t, language } = useLanguage();
  return (file: SubtitleFile): string => {
    const name = file.language ? nameOfLanguage(file.language, language) : file.note;
    if (!file.isAutomatic) return name ?? t('modals:details.subtitlesPlain');
    return name
      ? t('modals:details.subtitlesAutomatic', { name })
      : t('modals:details.subtitlesOnlyAutomatic');
  };
};

interface FieldProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onPick: (value: string) => void;
}

const Field: React.FC<FieldProps> = ({ label, ...choice }) => {
  const id = useId();
  return (
    <div className="min-w-0 flex-1 basis-52">
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <ChoiceField id={id} {...choice} />
    </div>
  );
};

type Subtitles = ReturnType<typeof useSubtitles>;

const SubtitleField: React.FC<{ files: SubtitleFile[]; subtitles: Subtitles }> = ({
  files,
  subtitles,
}) => {
  const { t } = useLanguage();
  const labels = files.map(useSubtitleLabel());
  // Two texts can have the same label, for example if no name mentions a language.
  const labelAt = (index: number) =>
    labels.indexOf(labels[index]) === labels.lastIndexOf(labels[index])
      ? labels[index]
      : `${labels[index]} (${files[index].name})`;
  return (
    <Field
      label={t('modals:details.subtitles')}
      value={(subtitles.isOn && subtitles.chosen?.name) || ''}
      options={[
        { value: '', label: t('modals:details.subtitlesOff') },
        ...files.map((file, index) => ({ value: file.name, label: labelAt(index) })),
      ]}
      onPick={subtitles.pick}
    />
  );
};

const labelOfVersion = ({ height, size }: FilmVersion): string =>
  Number(size) > 0 ? `${height}p, ${formatBytes(size, 0)}` : `${height}p`;

interface FilmOptionsProps {
  part: FilmPart;
  src: string | undefined;
  onHeight: (height: number) => void;
  subtitles: Subtitles;
}

/** Subtitles and size of the picture, each only if the find has a choice. */
export const FilmOptions: React.FC<FilmOptionsProps> = ({ part, src, onHeight, subtitles }) => {
  const { t } = useLanguage();
  const current = part.versions.find(({ url }) => url === src);
  return (
    <>
      <div className="flex flex-wrap gap-3 empty:hidden">
        {part.subtitles.length > 0 && (
          <SubtitleField files={part.subtitles} subtitles={subtitles} />
        )}
        {current && (
          <Field
            label={t('modals:details.quality')}
            value={String(current.height)}
            options={part.versions.map((version) => ({
              value: String(version.height),
              label: labelOfVersion(version),
            }))}
            onPick={(height) => onHeight(Number(height))}
          />
        )}
      </div>
      {subtitles.hasFailed && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>{t('modals:details.subtitlesFailed')}</p>
          <button type="button" onClick={subtitles.retry} className={SECONDARY_ACTION}>
            {t('common:retry')}
          </button>
        </div>
      )}
    </>
  );
};
