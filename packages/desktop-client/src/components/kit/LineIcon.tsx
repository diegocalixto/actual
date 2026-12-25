import React from 'react';

/** The small marks that stand in for a word, drawn as lines in one weight. */
const PATHS = {
  back: 'M14.5 5.5L8 12l6.5 6.5',
  next: 'M9.5 5.5L16 12l-6.5 6.5',
  refresh:
    'M20 11a8 8 0 0 0-13.7-5.7L4 7.5M4 4v3.5h3.5M4 13a8 8 0 0 0 13.7 5.7L20 16.5M20 20v-3.5h-3.5',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  eyeOff:
    'M9.9 5.8A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.3M6.4 7.2A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.5-1.2M3.5 3.5l17 17',
  calendar:
    'M7 5h10a3.5 3.5 0 0 1 3.5 3.5v9A3.5 3.5 0 0 1 17 21H7a3.5 3.5 0 0 1-3.5-3.5v-9A3.5 3.5 0 0 1 7 5zM3.5 10h17M8 2.8v4M16 2.8v4',
  down: 'M12 4v16M5 13l7 7 7-7',
  up: 'M12 20V4M5 11l7-7 7 7',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M4.5 12.5l5 5L19.5 7',
  lock: 'M7 10.5h10a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18v-5A2.5 2.5 0 0 1 7 10.5zM8 10.5V7.5a4 4 0 0 1 8 0v3',
  filter: 'M4 6h16M7 12h10M10 18h4',
  alert: 'M12 5v9M12 18.5v.1',
  cloudOff:
    'M8.7 6.6a5.6 5.6 0 0 1 8.5 4a4 4 0 0 1 3.3 6.4M17 18.5H7a4.5 4.5 0 0 1-.6-8.96M4 4l16 16',
  arrow: 'M4 12h16M13.5 5.5L20 12l-6.5 6.5',
} as const;

export type LineIconName = keyof typeof PATHS | 'more';

export function LineIcon({
  name,
  size = 24,
  weight = 2,
}: {
  name: LineIconName;
  size?: number;
  weight?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      style={{ display: 'block', flexShrink: 0 }}
    >
      {name === 'more' ? (
        <g fill="currentColor">
          <circle cx="6" cy="6" r="2.4" />
          <circle cx="18" cy="6" r="2.4" />
          <circle cx="6" cy="18" r="2.4" />
          <circle cx="18" cy="18" r="2.4" />
        </g>
      ) : (
        <path
          d={PATHS[name]}
          fill="none"
          stroke="currentColor"
          strokeWidth={weight}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
