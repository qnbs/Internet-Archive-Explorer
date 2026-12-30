import type { Page, Route } from '@playwright/test';

/** Every media element plays it, also one for films. */
export function makeSilentWav(seconds: number): Buffer {
  const sampleRate = 8000;
  const dataSize = sampleRate * seconds;
  const buffer = Buffer.alloc(44 + dataSize, 128);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  return buffer;
}

/** Answers with the part that the browser asks for, as the archive does. Needed to jump in it. */
export const sendMedia = (route: Route, body: Buffer) => {
  const [, from] = /bytes=(\d+)-/.exec(route.request().headers().range ?? '') ?? [];
  const start = Number(from ?? 0);
  return route.fulfill({
    status: from ? 206 : 200,
    contentType: 'audio/wav',
    headers: {
      'access-control-allow-origin': '*',
      'accept-ranges': 'bytes',
      ...(from && { 'content-range': `bytes ${start}-${body.length - 1}/${body.length}` }),
    },
    body: body.subarray(start),
  });
};

/** What can be heard right now, from the player at the bottom and from the opened find. */
export const sounding = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLMediaElement>('audio, video')]
      .filter((media) => !media.paused)
      .map((media) => decodeURIComponent(media.currentSrc.split('/download/')[1] ?? '')),
  );
