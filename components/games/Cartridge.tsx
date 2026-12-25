import type React from 'react';
import { Cover } from '@/components/shelf/Cover';
import type { ArchiveItemSummary } from '@/types';
import { type GameSystem, systemOf } from '@/utils/games';

/** The color of the plastic tells the systems apart. A few related ones share a color. */
const PLASTICS: Readonly<Record<GameSystem | 'other', string>> = {
  dos: 'fill-brand-bright',
  classic: 'fill-brand-bright',
  windows: 'fill-brand-deep',
  arcade: 'fill-brand-stripe',
  console: 'fill-brand-body',
  apple: 'fill-brand-sand',
  c64: 'fill-brand-clay',
  spectrum: 'fill-brand-rust',
  other: 'fill-brand-sand',
};

/** A drawn cartridge with the real picture of the game on its label. Decorative. */
export const Cartridge: React.FC<{ game: ArchiveItemSummary; className?: string }> = ({
  game,
  className = '',
}) => (
  <span aria-hidden="true" className={`relative block aspect-[120/124] ${className}`}>
    <svg viewBox="0 0 120 124" className="absolute inset-0 h-full w-full" focusable="false">
      <path
        d="M8 0h104a8 8 0 0 1 8 8v92h-12v24H12v-24H0V8a8 8 0 0 1 8-8z"
        className={PLASTICS[systemOf(game) ?? 'other']}
      />
      <path
        d="M24 106h8v18h-8zM40 106h8v18h-8zM56 106h8v18h-8zM72 106h8v18h-8zM88 106h8v18h-8zM0 6h5v38H0zM115 6h5v38h-5z"
        className="fill-brand-ink opacity-35"
      />
      <rect x="12" y="10" width="96" height="82" rx="3" className="fill-brand-label" />
      <path d="M12 86h96v3a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" className="fill-brand-stripe" />
    </svg>
    <Cover
      item={game}
      isSmall
      isWhole
      className="!absolute left-[13.5%] top-[11.5%] h-[54.5%] w-[73%]"
    />
  </span>
);
