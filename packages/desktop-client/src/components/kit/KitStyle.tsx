import React from 'react';

import { tokensCssFor } from '#components/v2lab/LabStyle';

/**
 * The scope the current screens paint inside.
 *
 * One class for all of them, phone and desktop: the values are the ones every
 * V2 screen already shares (`tokensCssFor`), plus the few this kit adds.
 */
export const KIT_CLASS = 'df-kit';

const KIT_DECLARATIONS = `
  --kit-radius: 18px;
  --kit-radius-sm: 12px;
  --kit-gap: 14px;
  --kit-card: var(--dfl-surface);
  --kit-warn: #f0b45c;
  --kit-warn-soft: rgba(240, 180, 92, 0.12);
  --kit-good-soft: rgba(79, 209, 139, 0.12);
  --kit-bad-soft: rgba(248, 122, 109, 0.12);
  --kit-accent: var(--dfl-hue-violet);
  --kit-accent-soft: rgba(155, 123, 255, 0.14);
  /* White on the accent has to clear 4.5:1, which the lighter violet does not. */
  --kit-accent-bold: #6a45e8;
`;

/**
 * Focus is drawn by the kit because its rows are bare buttons on a dark
 * ground, where the browser's own ring is lost; the reduced-motion rule is the
 * reader's setting and applies to every transition below it.
 */
const KIT_RULES = `
.${KIT_CLASS} :is(button, a, [role='button']):focus-visible {
  outline: 2px solid var(--kit-accent);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .${KIT_CLASS} * { transition: none !important; animation: none !important; }
}
`;

/** Literals for the phone's header, which is drawn outside this scope. */
export const kitChrome = {
  canvas: '#070a10',
  line: 'rgba(140, 172, 210, 0.10)',
  ink: '#e9eef6',
  accent: '#9b7bff',
} as const;

/** Mounted with the page, so the rules leave with it. */
export function KitStyle() {
  return (
    <style>
      {`${tokensCssFor(KIT_CLASS)}
.${KIT_CLASS} {${KIT_DECLARATIONS}}
${KIT_RULES}`}
    </style>
  );
}
