import type React from 'react';
import { SORT_OPTIONS } from '@/components/search/filterOptions';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { useLanguage } from '@/hooks/useLanguage';
import { ChoiceSetting, SwitchSetting, useSetting } from './controls';
import { SettingRow } from './SettingRow';

const PAGE_SIZES = [12, 24, 48, 96];

const PageSizeSetting: React.FC = () => {
  const [size, setSize] = useSetting('resultsPerPage');
  // Any number could be typed in before.
  const sizes = [...new Set([...PAGE_SIZES, size])].sort((a, b) => a - b);
  return (
    <SettingRow id="resultsPerPage">
      {(labels) => (
        <ChoiceField
          compact
          value={String(size)}
          options={sizes.map((count) => ({ value: String(count), label: String(count) }))}
          onPick={(next) => setSize(Number(next))}
          {...labels}
        />
      )}
    </SettingRow>
  );
};

export const SearchSettings: React.FC = () => {
  const { t } = useLanguage();
  return (
    <>
      <ChoiceSetting
        id="searchSort"
        options={SORT_OPTIONS.map((value) => ({ value, label: t(`searchPopover:sorts.${value}`) }))}
      />
      <PageSizeSetting />
      <SwitchSetting id="rememberFilters" />
      <SwitchSetting id="rememberSort" />
      <SwitchSetting id="showExplorerHub" />
    </>
  );
};
