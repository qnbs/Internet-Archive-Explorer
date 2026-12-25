import { useAtom } from 'jotai';
import type React from 'react';
import { ConnectAccount } from '@/components/my-archive/ConnectAccount';
import { myArchiveProfileAtom } from '@/store/archive';
import UploaderDetailView from './UploaderDetailView';

/** The own public account: first find it, then show it like any other profile. */
const MyArchiveView: React.FC = () => {
  const [profile, setProfile] = useAtom(myArchiveProfileAtom);
  if (!profile) return <ConnectAccount onConnect={setProfile} />;
  return <UploaderDetailView profile={profile} onBack={() => setProfile(null)} isMyArchiveView />;
};

export default MyArchiveView;
