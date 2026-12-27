import { describe, expect, it } from 'vitest';
import type { ArchiveFile } from '@/types';
import { findPlayableAudioFile, findPlayableAudioFiles, formatTime } from '@/utils/audioUtils';
import { findPlayableFile } from '@/utils/mediaUtils';

describe('audioUtils and mediaUtils', () => {
  it('orders multi-track album files by track number and preserves folder slashes in URLs', () => {
    const files: ArchiveFile[] = [
      {
        name: 'disc 1/10 Finale.mp3',
        source: 'derivative',
        format: 'VBR MP3',
        track: '10/10',
        title: 'Finale',
        length: '182.5',
      },
      {
        name: 'disc 1/02 Second Movement.mp3',
        source: 'derivative',
        format: 'VBR MP3',
        track: '2/10',
        title: 'Second Movement',
        length: '240',
      },
      {
        name: 'disc 1/01 Overture.mp3',
        source: 'derivative',
        format: 'VBR MP3',
        track: '1/10',
        title: 'Overture',
        length: '95',
      },
      {
        name: 'disc 1/01 Overture.flac',
        source: 'original',
        format: 'Flac',
        track: '1/10',
      },
    ];

    const tracks = findPlayableAudioFiles(files, 'symphony-1928');
    expect(tracks.map((track) => track.title)).toEqual(['Overture', 'Second Movement', 'Finale']);
    expect(tracks[0]?.url).toBe(
      'https://archive.org/download/symphony-1928/disc%201/01%20Overture.mp3',
    );
    expect(findPlayableAudioFile(files, 'symphony-1928')).toBe(
      'https://archive.org/download/symphony-1928/disc%201/01%20Overture.mp3',
    );
  });

  it('guards against missing format fields and rejects path traversal segments', () => {
    const malformed = [
      { name: '../secret.mp3', source: 'original', format: 'VBR MP3' },
      { name: 'chapter/02.mp3', source: 'original', format: undefined },
      { name: 'chapter/01.mp3', source: 'original', format: undefined },
    ] as unknown as ArchiveFile[];

    const tracks = findPlayableAudioFiles(malformed, 'audiobook-1');
    expect(tracks.map((track) => track.url)).toEqual([
      'https://archive.org/download/audiobook-1/chapter/01.mp3',
      'https://archive.org/download/audiobook-1/chapter/02.mp3',
    ]);
  });

  it('preserves nested folder paths for video and audio in findPlayableFile', () => {
    const videoFiles = [
      { name: 'reels/reel 1.mp4', source: 'derivative', format: 'h.264' },
    ] as ArchiveFile[];
    expect(findPlayableFile(videoFiles, 'film-1928', 'video')).toBe(
      'https://archive.org/download/film-1928/reels/reel%201.mp4',
    );

    const missingFormatAudio = [
      { name: 'tracks/part 1.mp3', source: 'original', format: undefined },
    ] as unknown as ArchiveFile[];
    expect(findPlayableFile(missingFormatAudio, 'radio-1928', 'audio')).toBe(
      'https://archive.org/download/radio-1928/tracks/part%201.mp3',
    );
  });

  it('formats finite durations safely and rejects NaN, Infinity, and negatives', () => {
    expect(formatTime(Number.NaN)).toBe('00:00');
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe('00:00');
    expect(formatTime(Number.NEGATIVE_INFINITY)).toBe('00:00');
    expect(formatTime(-12)).toBe('00:00');
    expect(formatTime(65)).toBe('01:05');
    expect(formatTime(3661)).toBe('1:01:01');
  });
});
