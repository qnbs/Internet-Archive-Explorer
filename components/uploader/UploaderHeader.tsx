import React from 'react';
import { CollectionIcon, PencilAltIcon, StarIcon, UploadIcon, WebIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import type { UploaderTab } from '@/types';
import { UploadsFilterControls } from './UploadsFilterControls';

// All props for UploadsFilterControls are passed through UploaderHeaderProps
type UploadsFilterControlsProps = React.ComponentProps<typeof UploadsFilterControls>;

interface UploaderHeaderProps extends UploadsFilterControlsProps {
  visibleTabs: UploaderTab[];
  activeTab: UploaderTab;
  setActiveTab: (tab: UploaderTab) => void;
}

const TabButton: React.FC<{
  tabId: UploaderTab;
  label: string;
  icon: React.ReactNode;
  activeTab: UploaderTab;
  onClick: (tab: UploaderTab) => void;
}> = React.memo(({ tabId, label, icon, activeTab, onClick }) => (
  <button
    type="button"
    onClick={() => onClick(tabId)}
    role="tab"
    aria-selected={activeTab === tabId}
    className={`inline-flex min-h-11 items-center space-x-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline focus-visible:outline-board ${
      activeTab === tabId
        ? 'bg-label text-label-ink border-b-4 border-b-stripe'
        : 'text-ink hover:bg-page/70'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
));

export const UploaderHeader: React.FC<UploaderHeaderProps> = (props) => {
  const { visibleTabs, activeTab, setActiveTab, ...controlsProps } = props;
  const { t } = useLanguage();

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

  return (
    <div className="bg-raised p-4 rounded-xl border border-line">
      <div className="w-full overflow-x-auto">
        <div
          className="inline-flex flex-nowrap gap-2 bg-page/70 p-1.5 rounded-xl border border-line"
          role="tablist"
          aria-label={t('uploaderDetail:aria.profileSections')}
        >
          {visibleTabs.map((tabId) => (
            <TabButton
              key={tabId}
              tabId={tabId}
              label={TABS_CONFIG[tabId].label}
              icon={TABS_CONFIG[tabId].icon}
              activeTab={activeTab}
              onClick={setActiveTab}
            />
          ))}
        </div>
      </div>

      <div
        className={`grid transition-all duration-300 ease-in-out motion-reduce:transition-none ${activeTab === 'uploads' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-line pt-4 mt-4">
            <UploadsFilterControls {...controlsProps} />
          </div>
        </div>
      </div>
    </div>
  );
};
