import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { useLanguage } from '@/hooks/useLanguage';
import type { ArchiveItemSummary } from '@/types';
import { consoleName, gameYear, isMadeForKeyboard, systemOf } from '@/utils/games';

/** "MS-DOS, 1990" */
export const useGameCredit = () => {
  const { t } = useLanguage();
  return (game: ArchiveItemSummary): string => {
    const system = systemOf(game);
    const machine = consoleName(game) ?? (system && t(`recRoom:systems.${system}`));
    return [machine, gameYear(game)].filter(Boolean).join(', ');
  };
};

/** Says only what is known about the controls. */
export const ControlsNote: React.FC<{ game: ArchiveItemSummary }> = ({ game }) => {
  const { t } = useLanguage();
  const isKeyboardGame = isMadeForKeyboard(game);
  return (
    <span className="inline-flex items-center gap-2">
      <Icon name={isKeyboardGame ? 'keyboard' : 'gamepad'} className="h-6 w-6" />
      {t(isKeyboardGame ? 'recRoom:controls.keyboard' : 'recRoom:controls.unchecked')}
    </span>
  );
};
