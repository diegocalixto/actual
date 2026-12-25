import React from 'react';
import type { ReactNode } from 'react';

/**
 * The app's own drawings: one for each kind of place money goes to, and one
 * for each screen. They are all made the same way, so that thirty of them side
 * by side still read as one hand: a 32×32 board, white for the thing itself,
 * half white for what is behind it, and the tile's own colour (`CUT`) for what
 * is carved out.
 */
const FULL = { fill: '#ffffff' } as const;
const HALF = { fill: '#ffffff', fillOpacity: 0.45 } as const;
/** `color` on the drawing is the ground it sits on: see `Glyph`. */
const CUT = { fill: 'currentColor' } as const;

function strokeOf(stroke: string, strokeWidth: number) {
  return {
    fill: 'none',
    stroke,
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
}
const line = (width: number) => strokeOf('#ffffff', width);
const halfLine = (width: number) => ({
  ...strokeOf('#ffffff', width),
  strokeOpacity: 0.45,
});
const cutLine = (width: number) => strokeOf('currentColor', width);

const DRAWINGS = {
  meal: (
    <>
      <circle cx="16" cy="16" r="7.5" {...HALF} />
      <path d="M4 5v6.2a3 3 0 0 0 6 0V5M7 5v22" {...line(2.3)} />
      <path
        d="M27.8 27V5c-3 1.2-4.3 4.5-4.3 8.5 0 2.2 1 3.5 2.3 3.8V27a1 1 0 0 0 2 0z"
        {...FULL}
      />
    </>
  ),
  burger: (
    <>
      <path d="M4 14C4 8.5 9 5 16 5s12 3.5 12 9z" {...FULL} />
      <rect x="3" y="16.2" width="26" height="4" rx="2" {...HALF} />
      <path d="M4 22.5h24V23a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" {...FULL} />
    </>
  ),
  cart: (
    <>
      <path d="M3 5h2.6a2 2 0 0 1 2 1.6L10 19.5" {...line(2.6)} />
      <path
        d="M8.5 9H28a1.5 1.5 0 0 1 1.5 1.9l-1.9 7.3A2.5 2.5 0 0 1 25.2 20H10.5z"
        {...FULL}
      />
      <circle cx="12.5" cy="26" r="2.6" {...HALF} />
      <circle cx="24" cy="26" r="2.6" {...HALF} />
    </>
  ),
  coffee: (
    <>
      <path d="M5 12h18v8a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" {...FULL} />
      <path d="M23 14.5h1.5a3.5 3.5 0 0 1 0 7H22" {...line(2.4)} />
      <path d="M10.5 8V5M16.5 8V4" {...halfLine(2.6)} />
    </>
  ),
  beer: (
    <>
      <path d="M7 11h14v13a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4z" {...FULL} />
      <path d="M21 14.5h2a3 3 0 0 1 3 3V20a3 3 0 0 1-3 3h-2" {...line(2.4)} />
      <path
        d="M6 9.5a3.5 3.5 0 0 1 3.2-5 5 5 0 0 1 8.6 0 3.5 3.5 0 0 1 4.2 5z"
        {...HALF}
      />
    </>
  ),
  exchange: (
    <>
      <path d="M5 11h19M18.5 5l6 6-6 6" {...line(3)} />
      <path d="M27 21.8H8M13.5 16.5l-5.7 5.3 5.7 5.7" {...halfLine(3)} />
    </>
  ),
  fuel: (
    <>
      <path d="M5 7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v21H5z" {...FULL} />
      <rect x="8.5" y="8" width="7" height="6" rx="1.5" {...CUT} />
      <path
        d="M19 17h2a2 2 0 0 1 2 2v3.5a2.3 2.3 0 0 0 4.6 0V12.5L23.5 8"
        {...halfLine(2.5)}
      />
    </>
  ),
  ride: (
    <>
      <path
        d="M8.5 13l2-5.2A3 3 0 0 1 13.3 6h5.4a3 3 0 0 1 2.8 1.8l2 5.2z"
        {...HALF}
      />
      <path d="M4 17a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v7H4z" {...FULL} />
      <path
        d="M6 24h4v2.5a1.5 1.5 0 0 1-1.5 1.5h-1A1.5 1.5 0 0 1 6 26.5zM22 24h4v2.5a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5z"
        {...FULL}
      />
      <circle cx="9.5" cy="18.5" r="1.9" {...CUT} />
      <circle cx="22.5" cy="18.5" r="1.9" {...CUT} />
    </>
  ),
  parking: <path d="M11.5 27V6h6a6.5 6.5 0 0 1 0 13h-6" {...line(4.2)} />,
  bus: (
    <>
      <rect x="5" y="4" width="22" height="21" rx="5" {...FULL} />
      <rect x="8.5" y="9" width="15" height="7" rx="1.5" {...CUT} />
      <circle cx="10.5" cy="20.5" r="1.7" {...CUT} />
      <circle cx="21.5" cy="20.5" r="1.7" {...CUT} />
      <path d="M8 25h4v3H8zM20 25h4v3h-4z" {...HALF} />
    </>
  ),
  plane: (
    <path
      d="M27.6 4.4c-1.6-1.6-4.2-1.1-5.7.4l-4.6 4.6L6 6.3 3.7 8.6l9 5.4-4.5 4.5-3.4-.5L3 19.8l4.9 2.4 2.4 4.9 1.8-1.8-.5-3.4 4.5-4.5 5.4 9 2.3-2.3-3.1-11.3 4.6-4.6c1.5-1.5 2-4.1.3-5.8z"
      {...FULL}
    />
  ),
  pill: (
    <g transform="rotate(45 16 16)">
      <path d="M9.5 16V9a6.5 6.5 0 0 1 13 0v7z" {...FULL} />
      <path d="M9.5 17.5h13V23a6.5 6.5 0 0 1-13 0z" {...HALF} />
    </g>
  ),
  heart: (
    <>
      <path
        d="M16 27.5S4 20.5 4 12.2A6.7 6.7 0 0 1 16 8.1a6.7 6.7 0 0 1 12 4.1c0 8.3-12 15.3-12 15.3z"
        {...FULL}
      />
      <path d="M8 16h4l2.2-4 3.6 7.5 2-3.5H24" {...cutLine(2.2)} />
    </>
  ),
  shield: (
    <>
      <path d="M16 3.5L5.5 7.3V15c0 6.7 4.3 11.3 10.5 13.5z" {...FULL} />
      <path d="M16 3.5l10.5 3.8V15c0 6.7-4.3 11.3-10.5 13.5z" {...HALF} />
    </>
  ),
  dumbbell: (
    <>
      <rect x="7" y="7.5" width="5" height="17" rx="2" {...FULL} />
      <rect x="20" y="7.5" width="5" height="17" rx="2" {...FULL} />
      <rect x="2.5" y="11.5" width="3.6" height="9" rx="1.6" {...HALF} />
      <rect x="25.9" y="11.5" width="3.6" height="9" rx="1.6" {...HALF} />
      <rect x="12" y="14.3" width="8" height="3.4" {...HALF} />
    </>
  ),
  ball: (
    <>
      <circle cx="16" cy="16" r="12" {...HALF} />
      <path d="M16 10.2l5.5 4-2.1 6.5h-6.8l-2.1-6.5z" {...FULL} />
      <path
        d="M16 10.2V4.5M21.5 14.2l5.6-1.9M19.4 20.7l3.4 4.7M12.6 20.7l-3.4 4.7M10.5 14.2l-5.6-1.9"
        {...line(2)}
      />
    </>
  ),
  screen: (
    <>
      <rect x="3" y="5" width="26" height="18" rx="4" {...HALF} />
      <path
        d="M13 9.7v8.6a1 1 0 0 0 1.5.9l7.2-4.3a1 1 0 0 0 0-1.7l-7.2-4.3a1 1 0 0 0-1.5.8z"
        {...FULL}
      />
      <path d="M10.5 27.5h11" {...line(2.6)} />
    </>
  ),
  loop: (
    <>
      <path d="M5.5 14.5A10.7 10.7 0 0 1 24.5 9.5M25.5 4.5v6h-6" {...line(3)} />
      <path
        d="M26.5 17.5A10.7 10.7 0 0 1 7.5 22.5M6.5 27.5v-6h6"
        {...halfLine(3)}
      />
    </>
  ),
  ticket: (
    <>
      <path
        d="M4 9.5A2.5 2.5 0 0 1 6.5 7h19A2.5 2.5 0 0 1 28 9.5V13a3 3 0 0 0 0 6v3.5a2.5 2.5 0 0 1-2.5 2.5h-19A2.5 2.5 0 0 1 4 22.5V19a3 3 0 0 0 0-6z"
        {...FULL}
      />
      <path d="M19.5 10.5v11" strokeDasharray="2.2 3" {...cutLine(2.2)} />
    </>
  ),
  shirt: (
    <>
      <path
        d="M11 4.5L3.5 8.8l2.7 6 3.3-1.2V27h13V13.6l3.3 1.2 2.7-6L21 4.5a5 5 0 0 1-10 0z"
        {...FULL}
      />
      <path d="M9.5 22h13v5h-13z" fill="var(--tile)" fillOpacity=".45" />
    </>
  ),
  mortarboard: (
    <>
      <path d="M16 5L2 12l14 7 14-7z" {...FULL} />
      <path d="M8 17v5.5c0 1.8 3.6 4 8 4s8-2.2 8-4V17l-8 4z" {...HALF} />
      <path d="M28.7 13v7.5" {...line(2.2)} />
    </>
  ),
  children: (
    <>
      <circle cx="11" cy="9" r="5" {...HALF} />
      <path
        d="M2.5 27c0-6 3.6-10 8.5-10 1.8 0 3.5.5 4.8 1.5-1.8 2-2.8 4.9-2.8 8.5z"
        {...HALF}
      />
      <circle cx="21.5" cy="14.5" r="4" {...FULL} />
      <path d="M14.5 28c0-4.8 2.9-7.8 7-7.8s7 3 7 7.8z" {...FULL} />
    </>
  ),
  scissors: (
    <>
      <circle cx="8.5" cy="8" r="3.8" {...line(2.6)} />
      <circle cx="8.5" cy="24" r="3.8" {...line(2.6)} />
      <path d="M11.7 10.2L27.5 24" {...line(2.8)} />
      <path d="M11.7 21.8L27.5 8" {...halfLine(2.8)} />
    </>
  ),
  gift: (
    <>
      <rect x="5.5" y="15" width="21" height="13" rx="2.5" {...FULL} />
      <rect x="3.5" y="9" width="25" height="5" rx="2" {...HALF} />
      <path d="M16 9v19" {...cutLine(2.4)} />
      <path
        d="M16 9c-6 0-7.5-5.5-4-5.5 3 0 4 5.5 4 5.5zM16 9c6 0 7.5-5.5 4-5.5-3 0-4 5.5-4 5.5z"
        {...line(2.2)}
      />
    </>
  ),
  phone: (
    <>
      <rect x="8" y="3" width="16" height="26" rx="4" {...FULL} />
      <rect
        x="10.8"
        y="7"
        width="10.4"
        height="15"
        rx="1"
        fill="var(--tile)"
        fillOpacity=".62"
      />
      <rect x="13.5" y="24" width="5" height="2" rx="1" {...CUT} />
    </>
  ),
  wifi: (
    <>
      <path d="M3.5 13a18 18 0 0 1 25 0" {...halfLine(3)} />
      <path d="M8 18.2a11.6 11.6 0 0 1 16 0" {...line(3)} />
      <circle cx="16" cy="24.5" r="3" {...FULL} />
    </>
  ),
  spark: (
    <>
      <path
        d="M13 5c.9 6 3.1 8.2 9 9-5.9.8-8.1 3-9 9-.9-6-3.1-8.2-9-9 5.9-.8 8.1-3 9-9z"
        {...FULL}
      />
      <path
        d="M24.5 17.5c.5 3.3 1.7 4.5 5 5-3.3.5-4.5 1.7-5 5-.5-3.3-1.7-4.5-5-5 3.3-.5 4.5-1.7 5-5z"
        {...HALF}
      />
    </>
  ),
  apps: (
    <>
      <rect x="4" y="4" width="10.5" height="10.5" rx="3" {...FULL} />
      <rect x="17.5" y="4" width="10.5" height="10.5" rx="3" {...HALF} />
      <rect x="4" y="17.5" width="10.5" height="10.5" rx="3" {...HALF} />
      <rect x="17.5" y="17.5" width="10.5" height="10.5" rx="3" {...FULL} />
    </>
  ),
  cloud: (
    <path
      d="M9 25.5a6.5 6.5 0 0 1-.7-13 8.5 8.5 0 0 1 16.2 2.2A5.5 5.5 0 0 1 24 25.5z"
      {...FULL}
    />
  ),
  bolt: (
    <>
      <circle cx="16" cy="16" r="12.5" {...HALF} />
      <path d="M18 4.5L8.5 17.8h6L13.5 27.5 23.5 14h-6.3z" {...FULL} />
    </>
  ),
  drop: (
    <>
      <path
        d="M16 3.5s9 9.6 9 15.7a9 9 0 0 1-18 0C7 13.1 16 3.5 16 3.5z"
        {...FULL}
      />
      <path d="M12 19.5a4.2 4.2 0 0 0 4.2 4.2" {...cutLine(2.4)} />
    </>
  ),
  house: (
    <>
      <path
        d="M7 14.5V26a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V14.5L16 7z"
        {...HALF}
      />
      <path d="M3.5 15L16 4.5 28.5 15" {...line(3.2)} />
      <path
        d="M13 28v-6.5a1.5 1.5 0 0 1 1.5-1.5h3a1.5 1.5 0 0 1 1.5 1.5V28z"
        {...FULL}
      />
    </>
  ),
  broom: (
    <>
      <path d="M27 5L16.5 15.5" {...line(3)} />
      <path
        d="M11 12.5l8.5 8.5c-2 5-7 7.5-15.5 7C3.5 20 6 14.5 11 12.5z"
        {...HALF}
      />
      <path d="M11.5 11.5l9 9" {...line(3)} />
    </>
  ),
  coin: (
    <>
      <circle cx="16" cy="10" r="6.5" {...FULL} />
      <path d="M5 19h22v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" {...HALF} />
      <path d="M10 19h12" {...line(2.8)} />
    </>
  ),
  bank: (
    <>
      <path d="M16 3.5L3.5 10v2.5h25V10z" {...FULL} />
      <path d="M6.5 15h4v8h-4zM14 15h4v8h-4zM21.5 15h4v8h-4z" {...HALF} />
      <rect x="3.5" y="25" width="25" height="3.5" rx="1" {...FULL} />
    </>
  ),
  tax: (
    <>
      <path d="M7 3.5h18v25l-3-2.3-3 2.3-3-2.3-3 2.3-3-2.3-3 2.3z" {...HALF} />
      <path d="M20.5 9.5l-9 12" {...line(2.6)} />
      <circle cx="12" cy="10.7" r="2.3" {...FULL} />
      <circle cx="20" cy="20.3" r="2.3" {...FULL} />
    </>
  ),
  calculator: (
    <>
      <rect x="6" y="3.5" width="20" height="25" rx="4" {...FULL} />
      <rect x="9.5" y="7" width="13" height="5" rx="1.5" {...CUT} />
      <g {...CUT}>
        <circle cx="11.5" cy="17" r="1.7" />
        <circle cx="16" cy="17" r="1.7" />
        <circle cx="20.5" cy="17" r="1.7" />
        <circle cx="11.5" cy="22.8" r="1.7" />
        <circle cx="16" cy="22.8" r="1.7" />
        <circle cx="20.5" cy="22.8" r="1.7" />
      </g>
    </>
  ),
  banknote: (
    <>
      <path d="M7 7h20a2.5 2.5 0 0 1 2.5 2.5V20" {...halfLine(2.6)} />
      <rect x="2.5" y="11" width="23" height="15" rx="3" {...FULL} />
      <circle cx="14" cy="18.5" r="3.6" {...CUT} />
    </>
  ),
  growth: (
    <>
      <path
        d="M5 20h4.5v8H5zM13.7 15.5h4.5V28h-4.5zM22.5 18H27v10h-4.5z"
        {...HALF}
      />
      <path d="M4.5 14l7-6.5 5.5 4L27 4.5M20.5 4.5H27V11" {...line(2.8)} />
    </>
  ),
  inflow: (
    <>
      <path d="M16 4v14.5M9.5 12.5L16 19l6.5-6.5" {...line(3.2)} />
      <path
        d="M4.5 20v4.5a3 3 0 0 0 3 3h17a3 3 0 0 0 3-3V20"
        {...halfLine(3)}
      />
    </>
  ),
  bag: (
    <>
      <path
        d="M6.5 10.5h19l1.8 15.2a2.5 2.5 0 0 1-2.5 2.8H7.2a2.5 2.5 0 0 1-2.5-2.8z"
        {...FULL}
      />
      <path d="M11 14V9a5 5 0 0 1 10 0v5" {...halfLine(2.6)} />
      <circle cx="11" cy="14.5" r="1.3" {...CUT} />
      <circle cx="21" cy="14.5" r="1.3" {...CUT} />
    </>
  ),
  dots: (
    <>
      <circle cx="7" cy="16" r="3.2" {...FULL} />
      <circle cx="16" cy="16" r="3.2" {...HALF} />
      <circle cx="25" cy="16" r="3.2" {...FULL} />
    </>
  ),
  question: (
    <>
      <path
        d="M10.5 11.2A5.6 5.6 0 0 1 21.5 12c0 3.8-5.5 4.2-5.5 8"
        {...line(3.6)}
      />
      <circle cx="16" cy="26" r="2.3" {...FULL} />
    </>
  ),
  store: (
    <>
      <path
        d="M6 15h20v11.5a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 6 26.5z"
        {...HALF}
      />
      <path
        d="M6 4h20l3 7.5a3.5 3.5 0 0 1-6.5 1.7 3.7 3.7 0 0 1-6.5 0 3.7 3.7 0 0 1-6.5 0A3.5 3.5 0 0 1 3 11.5z"
        {...FULL}
      />
      <rect x="13" y="20" width="6" height="8" rx="1" {...FULL} />
    </>
  ),
  person: (
    <>
      <circle cx="16" cy="10.5" r="6" {...FULL} />
      <path d="M4.5 28.5c0-6.5 4.7-10 11.5-10s11.5 3.5 11.5 10z" {...HALF} />
    </>
  ),
  card: (
    <>
      <rect x="3" y="6.5" width="26" height="19" rx="4" {...FULL} />
      <rect x="3" y="11" width="26" height="4.2" {...CUT} />
      <rect
        x="7"
        y="19"
        width="7"
        height="2.6"
        rx="1.3"
        fill="var(--tile)"
        fillOpacity=".6"
      />
    </>
  ),
  music: (
    <>
      <path d="M11.5 24V8l14-3v15.5" {...line(2.8)} />
      <circle cx="8.2" cy="24" r="4" {...FULL} />
      <circle cx="22.2" cy="20.8" r="4" {...HALF} />
    </>
  ),
  pawn: (
    <>
      <circle cx="16" cy="8" r="4.8" {...FULL} />
      <path d="M12 14h8l2 9.5H10z" {...HALF} />
      <rect x="10.5" y="12" width="11" height="3" rx="1.5" {...FULL} />
      <rect x="7" y="23.5" width="18" height="4.8" rx="2" {...FULL} />
    </>
  ),
  lens: (
    <>
      <circle cx="13.5" cy="13.5" r="8.5" {...line(3.2)} />
      <path d="M20.3 20.3L28 28" {...halfLine(4)} />
    </>
  ),
  wrench: (
    <>
      <path
        d="M27.5 9.2l-4.6 4.6-4.7-1.4-1.2-4.6L21.5 3.3a8 8 0 0 0-9.6 10.4L3.8 21.8a4.5 4.5 0 1 0 6.4 6.4l8.1-8.1a8 8 0 0 0 9.2-10.9z"
        {...FULL}
      />
      <circle cx="7.2" cy="24.8" r="1.8" {...CUT} />
    </>
  ),
  transfer: (
    <>
      <path d="M11 27V6M5 12l6-6 6 6" {...line(3)} />
      <path d="M21 5v21M15 20.5l6 6 6-6" {...halfLine(3)} />
    </>
  ),
  split: (
    <>
      <path d="M16 20.5c0-7.5 9-6 9-14" {...halfLine(3.2)} />
      <path d="M16 28v-7.5c0-7.5-9-6-9-14" {...line(3.2)} />
      <circle cx="25" cy="6" r="3.6" {...HALF} />
      <circle cx="7" cy="6" r="3.6" {...FULL} />
      <circle cx="16" cy="27" r="3.6" {...FULL} />
    </>
  ),
  home: (
    <>
      <path
        d="M7 14.5V25a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V14.5L16 7z"
        {...HALF}
      />
      <path d="M3.5 15L16 4.5 28.5 15" {...line(3.2)} />
    </>
  ),
  donut: (
    <>
      <circle cx="16" cy="16" r="9.5" {...halfLine(6.5)} />
      <path
        d="M16 6.5a9.5 9.5 0 0 1 8.2 14.3"
        fill="none"
        stroke="#fff"
        strokeWidth="6.5"
      />
    </>
  ),
  wallet: (
    <>
      <path d="M6 10V8.5A3.5 3.5 0 0 1 9.5 5H21a3 3 0 0 1 3 3v2" {...HALF} />
      <rect x="3" y="9.5" width="24" height="18" rx="4" {...FULL} />
      <path d="M29 15h-6.5a3.8 3.8 0 0 0 0 7.6H29z" {...CUT} />
      <path d="M29.5 16.3h-6.7a2.5 2.5 0 0 0 0 5h6.7z" {...FULL} />
    </>
  ),
  receipt: (
    <>
      <path
        d="M8 3.5h16A2.5 2.5 0 0 1 26.5 6v23l-3.5-2.8-3.5 2.8-3.5-2.8-3.5 2.8-3.5-2.8L5.5 29V6A2.5 2.5 0 0 1 8 3.5z"
        {...FULL}
      />
      <path
        d="M11 10h10M11 15.5h10M11 21h5.5"
        strokeOpacity=".75"
        {...cutLine(2.4)}
      />
    </>
  ),
  bars: (
    <>
      <rect x="4" y="17" width="6" height="11" rx="2" {...HALF} />
      <rect x="13" y="11" width="6" height="17" rx="2" {...HALF} />
      <rect x="22" y="4" width="6" height="24" rx="2" {...FULL} />
    </>
  ),
  grid: (
    <g {...FULL}>
      <circle cx="8" cy="8" r="3.6" />
      <circle cx="24" cy="8" r="3.6" />
      <circle cx="8" cy="24" r="3.6" />
      <circle cx="24" cy="24" r="3.6" />
    </g>
  ),
  calendar: (
    <>
      <rect x="4" y="6" width="24" height="22" rx="5" {...HALF} />
      <path d="M4 11a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v2H4z" {...FULL} />
      <path d="M10.5 3.5v4M21.5 3.5v4" {...line(2.8)} />
      <rect x="9" y="17" width="5" height="5" rx="1.5" {...FULL} />
    </>
  ),
  gear: (
    <>
      <path
        d="M13.7 3.5h4.6l.8 3.5 2.6 1.5 3.4-1.1 2.3 4-2.6 2.4v3l2.6 2.4-2.3 4-3.4-1.1-2.6 1.5-.8 3.5h-4.6l-.8-3.5-2.6-1.5-3.4 1.1-2.3-4 2.6-2.4v-3L4.6 11.4l2.3-4 3.4 1.1L12.9 7z"
        {...FULL}
      />
      <circle cx="16" cy="15.3" r="4.2" {...CUT} />
    </>
  ),
  sliders: (
    <>
      <path d="M4.5 9h23M4.5 16h23M4.5 23h23" {...halfLine(2.8)} />
      <circle cx="20.5" cy="9" r="3.8" {...FULL} />
      <circle cx="11" cy="16" r="3.8" {...FULL} />
      <circle cx="18" cy="23" r="3.8" {...FULL} />
    </>
  ),
  tag: (
    <>
      <path
        d="M4 6.5A2.5 2.5 0 0 1 6.5 4h9.2a3 3 0 0 1 2.1.9l9.3 9.3a3 3 0 0 1 0 4.2l-8.7 8.7a3 3 0 0 1-4.2 0L4.9 17.8a3 3 0 0 1-.9-2.1z"
        {...FULL}
      />
      <circle cx="10.5" cy="10.5" r="2.3" {...CUT} />
    </>
  ),
  check: (
    <>
      <circle cx="16" cy="16" r="12.5" {...HALF} />
      <path d="M9.5 16.5l4.5 4.5 9-10" {...line(3.6)} />
    </>
  ),
  envelope: (
    <>
      <path
        d="M3.5 11.5L16 3.5l12.5 8V25a3 3 0 0 1-3 3h-19a3 3 0 0 1-3-3z"
        {...HALF}
      />
      <path
        d="M3.5 13.5L16 21.5l12.5-8V25a3 3 0 0 1-3 3h-19a3 3 0 0 1-3-3z"
        {...FULL}
      />
      <rect x="9" y="8.5" width="14" height="6" rx="1.5" {...FULL} />
    </>
  ),
  plus: <path d="M16 6v20M6 16h20" {...line(3.6)} />,
  note: (
    <>
      <path
        d="M8 4h11l7 7v14a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"
        {...FULL}
      />
      <path d="M10.5 16h10M10.5 21.5h6.5" {...cutLine(2.6)} />
      <path d="M19 4v5a2 2 0 0 0 2 2h5z" {...CUT} fillOpacity={0.45} />
    </>
  ),
  trash: (
    <>
      <path
        d="M7.5 11h17l-1.2 14.3A3 3 0 0 1 20.3 28h-8.6a3 3 0 0 1-3-2.7z"
        {...FULL}
      />
      <path d="M13.3 15.5v7.5M18.7 15.5v7.5" {...cutLine(2.4)} />
      <path d="M5.5 7.5h21M12.5 7V5h7v2" {...halfLine(2.8)} />
    </>
  ),
  download: (
    <>
      <path d="M16 5v14M9.5 13l6.5 6.5 6.5-6.5" {...line(3.2)} />
      <path
        d="M5 21.5V23a4.5 4.5 0 0 0 4.5 4.5h13A4.5 4.5 0 0 0 27 23v-1.5"
        {...halfLine(3.2)}
      />
    </>
  ),
  eye: (
    <>
      <path
        d="M2.5 16S7.5 6.5 16 6.5 29.5 16 29.5 16 24.5 25.5 16 25.5 2.5 16 2.5 16z"
        {...HALF}
      />
      <circle cx="16" cy="16" r="5.4" {...FULL} />
    </>
  ),
  alert: (
    <>
      <circle cx="16" cy="16" r="12.5" {...HALF} />
      <path d="M16 9v8.5M16 23v.1" {...line(3.8)} />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type GlyphName = keyof typeof DRAWINGS;

/** Decorative always: what it stands for is written beside it. */
export function Glyph({
  name,
  size,
  ground,
}: {
  name: GlyphName;
  size: number;
  /** The colour behind it, which shows through the parts carved out. */
  ground: string;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      style={{
        display: 'block',
        flexShrink: 0,
        overflow: 'visible',
        color: ground,
      }}
    >
      {DRAWINGS[name]}
    </svg>
  );
}
