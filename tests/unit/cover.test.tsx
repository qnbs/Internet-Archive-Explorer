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

  it('comes from an address that may be stored, and from the other one if that fails', () => {
    const { container } = render(cover);
    const image = () => container.querySelector('img');
    expect(image()?.getAttribute('src')).toMatch(/^https:\/\/archive\.org\/cors\//);
    expect(image()?.getAttribute('crossorigin')).toBe('anonymous');
    fireEvent.error(image() as HTMLImageElement);
    expect(image()?.getAttribute('src')).toMatch(/^https:\/\/archive\.org\/download\//);
    expect(image()?.hasAttribute('crossorigin')).toBe(false);
  });

  it('is drawn if the archive answers with its temple', () => {
    const { container } = render(cover);
    loaded(container, 320, 220);
    expect(container.querySelector('img')).toBeNull();
  });
});
