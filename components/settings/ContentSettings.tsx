import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { View } from '@/types';
import { ChoiceSetting, OptionsSetting, SwitchSetting } from './controls';

const START_VIEWS: readonly { value: View; name: string }[] = [
  { value: 'explore', name: 'explore' },
  { value: 'forYou', name: 'forYou' },
  { value: 'movies', name: 'videothek' },
  { value: 'audio', name: 'audiothek' },
  { value: 'recroom', name: 'recRoom' },
  { value: 'books', name: 'books' },
  { value: 'image', name: 'imagesHub' },
  { value: 'library', name: 'library' },
  { value: 'scriptorium', name: 'scriptorium' },
  { value: 'aiArchive', name: 'aiArchive' },
];

export const ContentSettings: React.FC = () => {
  const { t } = useLanguage();
  return (
    <>
      <ChoiceSetting
        id="defaultView"
        options={START_VIEWS.map(({ value, name }) => ({ value, label: t(`sideMenu:${name}`) }))}
      />
      <OptionsSetting
        id="defaultDetailTabAll"
        options={(['description', 'files', 'related'] as const).map((value) => ({
          value,
          label: t(`common:${value}`),
        }))}
      />
      <OptionsSetting
        id="defaultUploaderDetailTab"
        options={(['uploads', 'collections', 'favorites'] as const).map((value) => ({
          value,
          label: t(`uploaderDetail:tabs.${value}`),
        }))}
      />
      <SwitchSetting id="autoplayMedia" />
      <SwitchSetting id="openLinksInSameTab" />
    </>
  );
};
