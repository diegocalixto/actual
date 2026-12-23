import type { ComponentType, SVGProps } from 'react';

import type { BudgetHue } from './budgetTokens';

export type BudgetIcon = ComponentType<SVGProps<SVGSVGElement>>;

export type LabEnvelope = {
  id: string;
  name: string;
  Icon: BudgetIcon;
  hue: BudgetHue;
  /** Planned for the month, in minor units. */
  budgeted: number;
  /** Already spent this month, in minor units. */
  spent: number;
  /**
   * What is left in the envelope, as the budget engine computes it.
   *
   * Given rather than derived: the engine's `leftover` is
   * `budgeted + spent + (carryover ? prevLeftover : max(0, prevLeftover))`, so
   * a balance rolled over from last month is part of it. `budgeted - spent`
   * sees none of that and reads zero on a month where the envelope was never
   * touched but still holds money.
   */
  available: number;
  /** Nobody set a limit, so there is nothing it could be over or have left. */
  hasNoLimit: boolean;
};
