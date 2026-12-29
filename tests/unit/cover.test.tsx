import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TrackArtwork } from '@/components/audiothek/TrackArtwork';
import { Cover } from '@/components/shelf/Cover';
import { MediaType } from '@/types';

afterEach(cleanup);

const loaded = (container: HTMLElement, width: number, height: number) => {
  const image = container.querySelector('img');
  if (!image) throw new Error('no picture');
  Object.defineProperty(image, 'naturalWidth', { value: width });
  Object.defineProperty(image, 'naturalHeight', { value: height });
  fireEvent.load(image);
};

const COVERS = [
  [
    'a find on a shelf',
    <Cover
      key="cover"
      item={{ identifier: 'book', title: 'A book', mediatype: MediaType.Texts }}
    />,
  ],
  ['a track', <TrackArtwork key="track" identifier="track" />],
] as const;

describe.each(COVERS)('the picture of %s', (_name, cover) => {
  it('stays if the archive has one', () => {
    const { container } = render(cover);
    loaded(container, 180, 263);
    expect(container.querySelector('img')).toBeTruthy();
  });

  it('is drawn if the archive answers with its temple', () => {
    const { container } = render(cover);
    loaded(container, 320, 220);
    expect(container.querySelector('img')).toBeNull();
  });
});
