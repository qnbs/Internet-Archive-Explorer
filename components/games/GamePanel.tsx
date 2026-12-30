import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useId } from 'react';
import { FIELD } from '@/components/ui/formStyles';
import { useAutosavedText } from '@/hooks/useAutosavedText';
import { useLanguage } from '@/hooks/useLanguage';
import { libraryItemsAtom, updateBestResultAtom } from '@/store/favorites';
import { type ArchiveItemSummary, MAX_RESULT_LENGTH } from '@/types';
import { keyCardOf, NAMED_KEYS } from '@/utils/gameKeys';

const HEADING = 'font-title text-base font-bold';

/** A field on the card keeps the colors of the card in every theme. */
const CARD_FIELD =
  'w-full min-h-11 rounded-md border-2 border-label-ink/70 bg-transparent px-3 py-2 text-label-ink placeholder:text-label-ink/70 focus:border-label-ink focus:outline-none focus:ring-2 focus:ring-label-ink';

const Key: React.FC<{ name: string }> = ({ name }) => {
  const { t } = useLanguage();
  return (
    <kbd className="inline-flex min-w-7 items-center justify-center rounded border border-label-ink/50 border-b-[3px] px-1.5 py-0.5 font-sans text-sm font-semibold">
      {NAMED_KEYS.has(name) ? t(`gameCard:keys.names.${name}`) : name}
    </kbd>
  );
};

/** The keys of a system, like the card that came with a cartridge. */
export const KeyCard: React.FC<{ game: ArchiveItemSummary }> = ({ game }) => {
  const { t } = useLanguage();
  const { advice, rows } = keyCardOf(game);
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="space-y-3">
      <h3 id={titleId} className={HEADING}>
        {t('gameCard:keys.title')}
      </h3>
      {rows.length > 0 && (
        <dl>
          {rows.map(({ action, keys }) => (
            <div
              key={action}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-label-ink/20 py-1.5"
            >
              <dt>{t(`gameCard:keys.actions.${action}`)}</dt>
              <dd className="flex gap-1">
                {keys.map((name) => (
                  <Key key={name} name={name} />
                ))}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-sm">{t(`gameCard:keys.advice.${advice}`)}</p>
    </section>
  );
};

/** The own best result. It belongs to the library entry, so the card saves the game along with it. */
export const BestResult: React.FC<{ game: ArchiveItemSummary; isOnCard?: boolean }> = ({
  game,
  isOnCard,
}) => {
  const { t } = useLanguage();
  const fieldId = useId();
  const saved = useAtomValue(libraryItemsAtom)[game.identifier];
  const update = useSetAtom(updateBestResultAtom);
  const { text, change, status } = useAutosavedText(saved?.bestResult ?? '', (result) =>
    update({ game, result, addsGame: isOnCard }),
  );
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={fieldId} className={isOnCard ? HEADING : 'font-semibold'}>
          {t('gameCard:best.title')}
        </label>
        <span role="status" className="text-sm">
          {status === 'saving' && t('favorites:details.notesSaving')}
          {status === 'saved' && t('favorites:details.notesSaved')}
        </span>
      </div>
      <input
        id={fieldId}
        value={text}
        onChange={(event) => change(event.target.value)}
        maxLength={MAX_RESULT_LENGTH}
        placeholder={t('gameCard:best.placeholder')}
        aria-describedby={isOnCard ? `${fieldId}-hint` : undefined}
        autoComplete="off"
        className={isOnCard ? CARD_FIELD : FIELD}
      />
      {isOnCard && (
        <p id={`${fieldId}-hint`} className="text-sm">
          {t(saved ? 'gameCard:best.hint' : 'gameCard:best.savesGame')}
        </p>
      )}
    </div>
  );
};

/** What lies next to a running game. */
export const GamePanel: React.FC<{ game: ArchiveItemSummary; id: string }> = ({ game, id }) => (
  <div
    id={id}
    className="max-h-[45%] shrink-0 space-y-6 overflow-y-auto bg-label p-4 text-label-ink landscape:max-h-none landscape:w-64 lg:landscape:w-72"
  >
    <KeyCard game={game} />
    <BestResult key={game.identifier} game={game} isOnCard />
  </div>
);
