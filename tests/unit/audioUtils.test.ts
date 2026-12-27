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

  it('orders multi-disc folders before per-disc track numbers and avoids duplicate bitrate tiers', () => {
    const multiDisc: ArchiveFile[] = [
      {
        name: 'disc 2/01.mp3',
        source: 'derivative',
        format: '128Kbps MP3',
        track: '1',
        title: 'D2T1',
      },
      {
        name: 'disc 1/02.mp3',
        source: 'derivative',
        format: '128Kbps MP3',
        track: '2',
        title: 'D1T2',
      },
      {
        name: 'disc 2/02.mp3',
        source: 'derivative',
        format: '128Kbps MP3',
        track: '2',
        title: 'D2T2',
      },
      {
        name: 'disc 1/01.mp3',
        source: 'derivative',
        format: '128Kbps MP3',
        track: '1',
        title: 'D1T1',
      },
      {
        name: 'disc 1/01_64kb.mp3',
        source: 'derivative',
        format: '64Kbps MP3',
        track: '1',
        title: 'D1T1 Low',
      },
    ];

    const tracks = findPlayableAudioFiles(multiDisc, 'box-set');
    expect(tracks.map((track) => track.title)).toEqual(['D1T1', 'D1T2', 'D2T1', 'D2T2']);
  });

  it('retains unlabeled same-extension tracks alongside format-labeled VBR MP3 tracks', () => {
    const mixed = [
      { name: '01.mp3', source: 'derivative', format: 'VBR MP3', track: '1', title: 'Track 1' },
      { name: '02.mp3', source: 'original', format: undefined, track: '2', title: 'Track 2' },
    ] as unknown as ArchiveFile[];

    const tracks = findPlayableAudioFiles(mixed, 'mixed-album');
    expect(tracks.map((track) => track.title)).toEqual(['Track 1', 'Track 2']);
  });

  it('keeps distinct tracks across mixed bitrate tiers and stays deterministic regardless of input order', () => {
    const mixedTiers: ArchiveFile[] = [
      { name: '02.mp3', source: 'derivative', format: '128Kbps MP3', track: '2', title: 'Second' },
      {
        name: '01.mp3',
        source: 'derivative',
        format: '320Kbps MP3',
        track: '1',
        title: 'First HQ',
      },
      {
        name: '01_64kb.mp3',
        source: 'derivative',
        format: '64Kbps MP3',
        track: '1',
        title: 'First LQ',
      },
      { name: 'v1.2/03-bonus.mp3', source: 'original', format: '', track: '3', title: 'Bonus' },
    ];

    const forward = findPlayableAudioFiles(mixedTiers, 'mixed-tiers');
    const reversed = findPlayableAudioFiles([...mixedTiers].reverse(), 'mixed-tiers');

    expect(forward.map((track) => track.title)).toEqual(['First HQ', 'Second', 'Bonus']);
    expect(reversed).toEqual(forward);
  });

  it('preserves distinct flat-directory tracks sharing a track number and breaks case ties deterministically', () => {
    const flatMultiDisc: ArchiveFile[] = [
      {
        name: 'CD1-01.mp3',
        source: 'derivative',
        format: 'VBR MP3',
        track: '1',
        title: 'Disc 1 Track 1',
      },
      {
        name: 'CD2-01.mp3',
        source: 'derivative',
        format: 'VBR MP3',
        track: '1',
        title: 'Disc 2 Track 1',
      },
      { name: 'CD1-01_64kb.mp3', source: 'derivative', format: '64Kbps MP3', title: 'Disc 1 Low' },
    ];
    expect(findPlayableAudioFiles(flatMultiDisc, 'flat-box').map((t) => t.title)).toEqual([
      'Disc 1 Track 1',
      'Disc 2 Track 1',
    ]);

    const caseVariants: ArchiveFile[] = [
      { name: '01.mp3', source: 'original', format: 'VBR MP3', title: 'lower' },
      { name: '01.MP3', source: 'original', format: 'VBR MP3', title: 'UPPER' },
    ];
    expect(findPlayableAudioFiles(caseVariants, 'case-test')).toEqual(
      findPlayableAudioFiles([...caseVariants].reverse(), 'case-test'),
    );

    const distinctCasePaths: ArchiveFile[] = [
      { name: 'A/Intro.mp3', source: 'original', format: 'VBR MP3', title: 'Upper Path' },
      { name: 'a/intro.mp3', source: 'original', format: 'VBR MP3', title: 'Lower Path' },
    ];
    expect(findPlayableAudioFiles(distinctCasePaths, 'case-paths')).toHaveLength(2);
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
