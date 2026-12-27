import type { ArchiveItemSummary } from './archive';

export interface PlayableAudioFile {
  url: string;
  name: string;
  title?: string;
  duration?: string;
}

export interface PlayableTrack extends ArchiveItemSummary {
  playableUrl: string;
  duration?: string;
  trackTitle?: string;
  fileName?: string;
}
