import React, { useRef } from 'react';
import { CollectionIcon, PencilAltIcon, StarIcon, UploadIcon, WebIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import type { UploaderTab } from '@/types';
import { UploadsFilterControls } from './UploadsFilterControls';

// All props for UploadsFilterControls are passed through UploaderHeaderProps
type UploadsFilterControlsProps = React.ComponentProps<typeof UploadsFilterControls>;

interface UploaderHeaderProps extends UploadsFilterControlsProps {
  tabIdPrefix: string;
  visibleTabs: UploaderTab[];
  activeTab: UploaderTab;
  setActiveTab: (tab: UploaderTab) => void;
}

const nextTabIndex = (key: string, index: number, length: number): number | null => {
  const map: Record<string, number> = {
    ArrowRight: (index + 1) % length,
    ArrowLeft: index <= 0 ? length - 1 : index - 1,
    Home: 0,
    End: length - 1,
  };
  return key in map ? map[key] : null;
};

const TabButton: React.FC<{
  id: string;
  controls: string;
  tabId: UploaderTab;
  label: string;
  icon: React.ReactNode;
  activeTab: UploaderTab;
  onClick: (tab: UploaderTab) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => void;
}> = React.memo(({ id, controls, tabId, label, icon, activeTab, onClick, onKeyDown }) => {
  const isSelected = activeTab === tabId;
  return (
    <button
      id={id}
      type="button"
      onClick={() => onClick(tabId)}
      onKeyDown={onKeyDown}
      role="tab"
      aria-selected={isSelected}
      aria-controls={controls}
      tabIndex={isSelected ? 0 : -1}
      className={`inline-flex min-h-11 items-center space-x-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline focus-visible:outline-board ${
        isSelected
          ? 'bg-label text-label-ink border-b-4 border-b-stripe'
          : 'text-ink hover:bg-page/70'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
});

export const UploaderHeader: React.FC<UploaderHeaderProps> = (props) => {
  const { tabIdPrefix, visibleTabs, activeTab, setActiveTab, ...controlsProps } = props;
  const { t } = useLanguage();
  const tabListRef = useRef<HTMLDivElement>(null);

  const TABS_CONFIG: Record<UploaderTab, { label: string; icon: React.ReactNode }> = {
    uploads: { label: t('uploaderDetail:tabs.uploads'), icon: <UploadIcon className="w-5 h-5" /> },
    collections: {
      label: t('uploaderDetail:tabs.collections'),
      icon: <CollectionIcon className="w-5 h-5" />,
    },
    favorites: {
      label: t('uploaderDetail:tabs.favorites'),
      icon: <StarIcon className="w-5 h-5" />,
    },
    reviews: {
      label: t('uploaderDetail:tabs.reviews'),
      icon: <PencilAltIcon className="w-5 h-5" />,
    },
    posts: { label: t('uploaderDetail:tabs.posts'), icon: <PencilAltIcon className="w-5 h-5" /> },
    webArchive: {
      label: t('uploaderDetail:tabs.webArchive'),
      icon: <WebIcon className="w-5 h-5" />,
    },
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = nextTabIndex(event.key, index, visibleTabs.length);
    if (next === null) return;
    event.preventDefault();
    const nextTab = visibleTabs[next];
    setActiveTab(nextTab);
    tabListRef.current
      ?.querySelector<HTMLButtonElement>(`#${CSS.escape(`${tabIdPrefix}-tab-${nextTab}`)}`)
      ?.focus();
  };

  return (
    <div className="bg-raised p-4 rounded-xl border border-line">
      <div className="w-full overflow-x-auto">
        <div
          ref={tabListRef}
          className="inline-flex flex-nowrap gap-2 bg-page/70 p-1.5 rounded-xl border border-line"
          role="tablist"
          aria-label={t('uploaderDetail:aria.profileSections')}
        >
          {visibleTabs.map((tabId, index) => (
            <TabButton
              key={tabId}
              id={`${tabIdPrefix}-tab-${tabId}`}
              controls={`${tabIdPrefix}-panel-${tabId}`}
              tabId={tabId}
              label={TABS_CONFIG[tabId].label}
              icon={TABS_CONFIG[tabId].icon}
              activeTab={activeTab}
              onClick={setActiveTab}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            />
          ))}
        </div>
      </div>

      {activeTab === 'uploads' && (
        <div className="border-t border-line pt-4 mt-4">
          <UploadsFilterControls {...controlsProps} />
        </div>
      )}
    </div>
  );
};
