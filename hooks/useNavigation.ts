import { useAtomValue, useSetAtom } from 'jotai';
import { useCallback } from 'react';
import { activeViewAtom, profileReturnViewAtom, selectedProfileAtom } from '@/store/app';
import { isBrowsingAllAtom, leaveSearchAtom } from '@/store/search';
import type { Profile, View } from '@/types';
import { creatorProfile, plainUploader } from '@/utils/profileAddress';

export const useNavigation = () => {
  const setActiveView = useSetAtom(activeViewAtom);
  const setSelectedProfile = useSetAtom(selectedProfileAtom);
  const setProfileReturnView = useSetAtom(profileReturnViewAtom);
  const currentView = useAtomValue(activeViewAtom);
  const leaveSearch = useSetAtom(leaveSearchAtom);
  const setIsBrowsingAll = useSetAtom(isBrowsingAllAtom);

  const navigateTo = useCallback(
    (view: View) => {
      // Whoever is looking at search results and goes to the start wants the start page.
      if (view === 'explore' && currentView === 'explore') leaveSearch();
      setIsBrowsingAll(false);
      setActiveView(view);
    },
    [currentView, leaveSearch, setIsBrowsingAll, setActiveView],
  );

  const navigateToProfile = useCallback(
    (profile: Profile) => {
      // From one profile to the next, the way back still leads to where the first was opened.
      if (currentView !== 'uploaderDetail') setProfileReturnView(currentView);
      setSelectedProfile(profile);
      setActiveView('uploaderDetail');
    },
    [currentView, setActiveView, setSelectedProfile, setProfileReturnView],
  );

  const navigateToUploader = useCallback(
    (uploader: string) => navigateToProfile(plainUploader(uploader)),
    [navigateToProfile],
  );

  const navigateToCreator = useCallback(
    (creatorName: string) => navigateToProfile(creatorProfile(creatorName)),
    [navigateToProfile],
  );

  const goBackFromProfile = useCallback(
    (returnView?: View) => {
      setSelectedProfile(null);
      setActiveView(returnView || 'explore');
    },
    [setActiveView, setSelectedProfile],
  );

  return {
    navigateTo,
    navigateToUploader,
    navigateToCreator,
    navigateToProfile,
    goBackFromProfile,
  };
};
