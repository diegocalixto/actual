import React from 'react';
import type { ReactNode } from 'react';

import { placeInk } from './places';
import type { PlaceId } from './places';

/**
 * The drawing on each button of Início: larger than a glyph and with a second
 * thing behind the first, in half white. `currentColor` is the button's own
 * colour, for what is carved out.
 */
const FULL = { fill: '#ffffff' } as const;
const SOFT = { fill: '#ffffff', fillOpacity: 0.34 } as const;
const CUT = { fill: 'currentColor' } as const;
const STROKE = {
  fill: 'none',
  stroke: '#ffffff',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const DRAWINGS: Record<PlaceId, ReactNode> = {
  spending: (
    <>
      <circle
        cx="30"
        cy="30"
        r="22"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.32"
        strokeWidth="13"
      />
      <path
        d="M30 8a22 22 0 0 1 19.05 33"
        fill="none"
        stroke="#ffffff"
        strokeWidth="13"
      />
      <g {...SOFT}>
        <rect x="66" y="12" width="26" height="7" rx="3.5" />
        <rect x="66" y="26.5" width="18" height="7" rx="3.5" />
        <rect x="66" y="41" width="22" height="7" rx="3.5" />
      </g>
    </>
  ),
  cards: (
    <>
      <rect x="24" y="2" width="62" height="40" rx="8" {...SOFT} />
      <rect x="2" y="16" width="64" height="42" rx="8" {...FULL} />
      <rect x="2" y="25" width="64" height="8" {...CUT} />
      <rect
        x="10"
        y="43"
        width="18"
        height="6"
        rx="3"
        {...CUT}
        fillOpacity="0.55"
      />
    </>
  ),
  accounts: (
    <>
      <path d="M10 18V13a7 7 0 0 1 7-7h41a6 6 0 0 1 6 6v6" {...SOFT} />
      <rect x="2" y="15" width="72" height="43" rx="9" {...FULL} />
      <path d="M74.5 28H57a8.5 8.5 0 0 0 0 17h17.5z" {...CUT} />
      <circle cx="58.5" cy="36.5" r="3.4" {...FULL} />
    </>
  ),
  subscriptions: (
    <>
      <g {...STROKE} strokeWidth="7">
        <path d="M10 25.5A20.5 20.5 0 0 1 45.5 16" />
        <path d="M50 5.5V19H36.5" />
      </g>
      <g {...STROKE} strokeWidth="7" strokeOpacity="0.42">
        <path d="M50 34.5A20.5 20.5 0 0 1 14.5 44" />
        <path d="M10 54.5V41h13.5" />
      </g>
    </>
  ),
  entries: (
    <>
      <path d="M34 4h36a5 5 0 0 1 5 5v44l-6-4.5-6 4.5-6-4.5-6 4.5" {...SOFT} />
      <path
        d="M12 2h36a6 6 0 0 1 6 6v50l-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5V8a6 6 0 0 1 6-6z"
        {...FULL}
      />
      <rect x="15" y="14" width="22" height="6" rx="3" {...CUT} />
      <g {...CUT} fillOpacity="0.5">
        <rect x="15" y="26" width="28" height="6" rx="3" />
        <rect x="15" y="38" width="17" height="6" rx="3" />
      </g>
    </>
  ),
  reports: (
    <>
      <g {...SOFT}>
        <rect x="2" y="38" width="14" height="20" rx="4" />
        <rect x="22" y="28" width="14" height="30" rx="4" />
        <rect x="42" y="34" width="14" height="24" rx="4" />
      </g>
      <rect x="62" y="16" width="14" height="42" rx="4" {...FULL} />
      <path d="M6 24l22-12 20 7L70 3" {...STROKE} strokeWidth="4.5" />
    </>
  ),
  more: (
    <>
      <g {...FULL}>
        <rect x="2" y="4" width="22" height="22" rx="6" />
        <rect x="32" y="34" width="22" height="22" rx="6" />
      </g>
      <g {...SOFT}>
        <rect x="32" y="4" width="22" height="22" rx="6" />
        <rect x="2" y="34" width="22" height="22" rx="6" />
      </g>
    </>
  ),
};

export function PlaceArt({ id, width = 92 }: { id: PlaceId; width?: number }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 92 60"
      width={width}
      height={Math.round((width * 60) / 92)}
      style={{
        display: 'block',
        flexShrink: 0,
        overflow: 'visible',
        color: placeInk(id),
      }}
    >
      {DRAWINGS[id]}
    </svg>
  );
}
