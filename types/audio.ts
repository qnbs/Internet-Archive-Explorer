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
  /** The find holds texts with times. Unknown for tracks that were saved before 1.5. */
  hasTexts?: boolean;
}
