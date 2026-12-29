import type React from 'react';

/** A turning wheel looks still without marks, hence the three teeth. */
const Reel: React.FC<{ x: number }> = ({ x }) => (
  <g className="origin-center animate-spin [animation-duration:1.6s] [transform-box:fill-box] motion-reduce:animate-none">
    <circle cx={x} cy={11} r={4.5} className="fill-label-ink" />
    {[0, 120, 240].map((angle) => (
      <path
        key={angle}
        d={`M${x} 11v-3`}
        transform={`rotate(${angle} ${x} 11)`}
        className="stroke-label"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    ))}
  </g>
);

/** A cassette whose reels turn: the one thing in the app that moves by itself, while it loads. */
export const Reels: React.FC<{ className: string }> = ({ className }) => (
  <svg viewBox="0 0 36 24" aria-hidden="true" className={`shrink-0 ${className}`}>
    <rect
      x={1}
      y={1}
      width={34}
      height={22}
      rx={3}
      className="fill-label stroke-board"
      strokeWidth={2}
    />
    <path d="M9 22.5l2-4h14l2 4" className="fill-stripe" />
    <Reel x={11} />
    <Reel x={25} />
  </svg>
);
