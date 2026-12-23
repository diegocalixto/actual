import type { ComponentType, SVGProps } from 'react';

import type { CategoryHue } from './reportsTokens';

export type ReportsIcon = ComponentType<SVGProps<SVGSVGElement>>;

export type DayPoint = {
  /** 1-based day of the month. */
  day: number;
  label: string;
  /** Running totals for the period, so every point answers "so far this month". */
  income: number;
  expenses: number;
  /** Always `income - expenses` at this point. Never stored separately. */
  net: number;
};

export type ExpenseCategory = {
  id: string;
  name: string;
  amount: number;
  hue: CategoryHue;
  Icon: ReportsIcon;
};
