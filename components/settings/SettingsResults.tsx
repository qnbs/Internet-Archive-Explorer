import { useAtomValue } from 'jotai';
import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { settingsAtom } from '@/store/settings';
import { type FoundSetting, findSettings } from '@/utils/settingsIndex';

interface SettingsResultsProps {
  query: string;
  onPick: (setting: FoundSetting) => void;
}

/** What fits the search, from all sections. */
export const SettingsResults: React.FC<SettingsResultsProps> = ({ query, onPick }) => {
  const { t } = useLanguage();
  const { aiProvider } = useAtomValue(settingsAtom);
  const found = findSettings(query, aiProvider ?? 'gemini', t);
  return (
    <>
      <p role="status" className="pb-2 pt-4 text-soft">
        {found.length > 0
          ? t('settings:find.count', { count: found.length })
          : t('settings:find.nothing')}
      </p>
      <ul className="divide-y divide-line">
        {found.map((setting) => {
          const text = `settings:${setting.section}.${setting.id}`;
          return (
            <li key={setting.id}>
              <button
                type="button"
                onClick={() => onPick(setting)}
                className="group block min-h-11 w-full rounded-md px-3 py-3 text-left hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="font-semibold text-ink group-hover:underline">{t(text)}</span>
                  <span className="text-sm text-soft">
                    {t(`settings:sections.${setting.section}`)}
                  </span>
                </span>
                <span className="mt-0.5 block text-sm text-soft">{t(`${text}Desc`)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
};
