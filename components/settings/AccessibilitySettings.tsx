import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { OptionsSetting, SwitchSetting } from './controls';

export const AccessibilitySettings: React.FC = () => {
  const { t } = useLanguage();
  return (
    <>
      <OptionsSetting
        id="fontSize"
        options={(['sm', 'base', 'lg'] as const).map((value) => ({
          value,
          label: t(`settings:accessibility.sizes.${value}`),
        }))}
      />
      <SwitchSetting id="highContrast" storedAs="highContrastMode" />
      <SwitchSetting id="underlineLinks" />
      <SwitchSetting id="disableAnimations" />
    </>
  );
};
