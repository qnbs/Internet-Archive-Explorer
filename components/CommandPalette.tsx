import { Command } from 'cmdk';
import { useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { FIELD } from '@/components/ui/formStyles';
import { Modal } from '@/components/ui/Modal';
import { useCommands } from '@/hooks/useCommands';
import { useLanguage } from '@/hooks/useLanguage';
import { startSearchAtom } from '@/store/search';
import { findCommands, type PaletteCommand } from '@/utils/findCommands';

const GROUPS = ['areas', 'actions'] as const;

const Row: React.FC<{ command: PaletteCommand; onRun: (command: PaletteCommand) => void }> = ({
  command,
  onRun,
}) => (
  <Command.Item
    value={command.id}
    onSelect={() => onRun(command)}
    className="group flex min-h-11 cursor-pointer scroll-mb-4 scroll-mt-24 items-center gap-3 rounded-md px-3 py-2 text-ink data-[selected=true]:bg-label data-[selected=true]:text-label-ink"
  >
    <span aria-hidden="true" className="shrink-0 [&>svg]:h-5 [&>svg]:w-5">
      {command.icon}
    </span>
    <span className="min-w-0 [overflow-wrap:anywhere]">
      <span className="block font-semibold">{command.label}</span>
      <span className="block text-sm text-soft group-data-[selected=true]:text-label-ink">
        {command.hint}
      </span>
    </span>
  </Command.Item>
);

/** Goes to any area, action or setting, or searches the whole archive for what was typed. */
export const CommandPalette: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useLanguage();
  const commands = useCommands();
  const startSearch = useSetAtom(startSearchAtom);
  const [typed, setTyped] = useState('');
  // On touch screens the focus starts on the dialog, so no keyboard covers the list.
  const [startsInField] = useState(
    () => window.matchMedia('(hover: hover) and (pointer: fine)').matches,
  );
  const query = typed.trim();

  const run = (command: PaletteCommand) => {
    command.run();
    onClose();
  };
  const searchArchive: PaletteCommand = {
    id: 'search-archive',
    group: 'actions',
    icon: <Icon name="search" />,
    label: t('commandPalette:searchArchive', { query }),
    hint: t('commandPalette:searchArchiveDesc'),
    words: '',
    run: () => startSearch(query),
  };

  return (
    <Modal onClose={onClose} title={t('commandPalette:title')} isChoice bodyClassName="px-4 pb-4">
      <Command shouldFilter={false} loop label={t('commandPalette:title')}>
        <div className="sticky top-0 z-10 bg-page pb-2 pt-4">
          <Command.Input
            autoFocus={startsInField}
            value={typed}
            onValueChange={setTyped}
            placeholder={t('commandPalette:placeholder')}
            className={FIELD}
          />
        </div>
        {/* The height stays while the list gets shorter, so the dialog does not jump. */}
        <Command.List label={t('commandPalette:title')} className="sm:min-h-[26rem]">
          {query
            ? [...findCommands(commands, query), searchArchive].map((command) => (
                <Row key={command.id} command={command} onRun={run} />
              ))
            : GROUPS.map((group) => (
                <Command.Group
                  key={group}
                  heading={t(`commandPalette:groups.${group}`)}
                  className="[&>[cmdk-group-heading]]:px-3 [&>[cmdk-group-heading]]:pb-1 [&>[cmdk-group-heading]]:pt-3 [&>[cmdk-group-heading]]:text-sm [&>[cmdk-group-heading]]:text-soft"
                >
                  {commands
                    .filter((command) => command.group === group)
                    .map((command) => (
                      <Row key={command.id} command={command} onRun={run} />
                    ))}
                </Command.Group>
              ))}
        </Command.List>
      </Command>
    </Modal>
  );
};
