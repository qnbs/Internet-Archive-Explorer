import { useAtom } from 'jotai';
import type React from 'react';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { useLanguage } from '@/hooks/useLanguage';
import { gameFiltersAtom } from '@/store/games';
import { GAME_DECADES, GAME_SYSTEMS, type GameSystem } from '@/utils/games';

const CHIP =
  'relative flex min-h-11 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-md border-2 px-3.5 font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-board';
const CHOSEN = 'border-label bg-label text-label-ink shadow-[inset_0_-4px_0_rgb(var(--stripe))]';

/** Which system and which years. */
export const GameFilterBar: React.FC = () => {
  const { t } = useLanguage();
  const [filters, setFilters] = useAtom(gameFiltersAtom);
  const choices: { system: GameSystem | null; label: string }[] = [
    { system: null, label: t('recRoom:allSystems') },
    ...GAME_SYSTEMS.map((system) => ({ system, label: t(`recRoom:systems.${system}`) })),
  ];
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start">
      <fieldset className="min-w-0 flex-1">
        <legend className="sr-only">{t('recRoom:filterSystem')}</legend>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 md:py-0">
          {choices.map(({ system, label }) => (
            <label
              key={label}
              className={`${CHIP} ${filters.system === system ? CHOSEN : 'border-edge hover:bg-raised'}`}
            >
              <input
                type="radio"
                name="game-system"
                className="sr-only"
                checked={filters.system === system}
                onChange={({ target }) => {
                  setFilters({ ...filters, system });
                  target.parentElement?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
                }}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="md:w-48">
        <ChoiceField
          aria-label={t('recRoom:years')}
          value={String(filters.decade ?? '')}
          options={[
            { value: '', label: t('recRoom:allYears') },
            ...GAME_DECADES.map((year) => ({
              value: String(year),
              label: t('recRoom:decade', { year }),
            })),
          ]}
          onPick={(decade) => setFilters({ ...filters, decade: Number(decade) || null })}
        />
      </div>
    </div>
  );
};
