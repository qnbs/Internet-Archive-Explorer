import { useAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { ConnectAccount } from '@/components/my-archive/ConnectAccount';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { myArchiveProfileAtom } from '@/store/archive';
import UploaderDetailView from './UploaderDetailView';

/** The own public account: first find it, then show it like any other profile. */
const MyArchiveView: React.FC = () => {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const [profile, setProfile] = useAtom(myArchiveProfileAtom);
  const [isChanging, setIsChanging] = useState(false);
  // The pressed button is gone then, so the heading of the next page takes the focus.
  const [hasActed, setHasActed] = useState(false);
  const change = (isOpen: boolean) => {
    setHasActed(true);
    setIsChanging(isOpen);
  };

  if (!profile || isChanging) {
    return (
      <ConnectAccount
        current={profile ?? undefined}
        takesFocus={hasActed}
        onKeep={() => change(false)}
        onConnect={(next) => {
          setProfile(next);
          change(false);
        }}
      />
    );
  }
  const forget = () => {
    setHasActed(true);
    setProfile(null);
    addToast(t('myArchive:dashboard.forgotten', { name: profile.name }), 'info');
  };
  return (
    <UploaderDetailView
      // Tabs and filters of another account do not fit.
      key={profile.searchIdentifier}
      profile={profile}
      onBack={() => undefined}
      ownAccount={{ takesFocus: hasActed, onChange: () => change(true), onForget: forget }}
    />
  );
};

export default MyArchiveView;
