import React from 'react';

/** The scope of the few values below, which only make sense here. */
export const BUDGET_MOBILE_ROOT_CLASS = 'df-budget-mobile-v2';

/** Measurements several components on this screen have to agree on. */
export const budgetLayout = {
  gutter: 16,
  /** Between sections, and between one group and the next. */
  stackGap: 18,
  /** The side a control gets under a finger: the 44pt iOS asks for. */
  touchTarget: 44,
};

const BUDGET_DECLARATIONS = `
  /* How a category reads at a glance. Amber is attention, never alarm; coral
     is for a balance that has actually gone below zero. */
  --dfmb-calm: #8fa6c4;
  --dfmb-watch: #f0a63c;
  --dfmb-tight: #ffb44f;
  --dfmb-over: var(--dfl-negative);
  --dfmb-label: var(--dfl-text-3);
  /* Behind every bar on the screen. */
  --dfmb-track: rgba(140, 172, 210, 0.16);
`;

/** The ground, for what is drawn outside the class: shown as a page is pulled. */
export const chromeCanvas = '#070a10';

/** Mounted with the page, so the rules leave with it. */
export function BudgetMobileStyle() {
  return (
    <style>{`.${BUDGET_MOBILE_ROOT_CLASS} {${BUDGET_DECLARATIONS}}`}</style>
  );
}
