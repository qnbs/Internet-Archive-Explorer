import type React from 'react';
import { useState } from 'react';
import { useCover } from '@/hooks/useCover';
import { coverAddresses } from '@/utils/imageUtils';

/** The archive never sends the portrait of an account with the permission to read it. */
const addressesOf = (identifier: string) => {
  const addresses = coverAddresses(identifier);
  return identifier.startsWith('@')
    ? addresses.filter(({ crossOrigin }) => !crossOrigin)
    : addresses;
};

/**
 * The sign or portrait that a collection or an account has in the archive, on a label.
 * Decorative: the name always stands next to it. White paper takes the color of the label.
 */
export const ArchivePicture: React.FC<{
  /** Empty if there is no picture to ask for. */
  identifier: string;
  /** Stands there until the picture has come, and if none comes. */
  children: React.ReactNode;
}> = ({ identifier, children }) => {
  const cover = useCover(identifier, addressesOf(identifier));
  const [shown, setShown] = useState('');
  const isShown = cover !== null && shown === cover.src;
  return (
    <span
      aria-hidden="true"
      className="relative flex h-[60px] w-20 shrink-0 items-center justify-center overflow-hidden rounded-[3px] bg-label text-label-ink"
    >
      {!isShown && children}
      {cover && (
        <img
          key={cover.src}
          {...cover}
          onLoad={(event) => {
            cover.onLoad(event);
            setShown(cover.src);
          }}
          alt=""
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-contain mix-blend-multiply ${isShown ? '' : 'opacity-0'}`}
        />
      )}
    </span>
  );
};
