import type { ReactNode, RefObject } from 'react';

/** A category and its plan, for the month on screen. Integer minor units. */
export type Envelope = {
  id: string;
  name: string;
  budgeted: number;
  spent: number;
  /**
   * What is left, as the budget engine computes it: whatever was carried over
   * from last month is part of it, which `budgeted - spent` cannot see.
   */
  available: number;
  /** Nobody set a limit, so there is nothing it could be over or have left. */
  hasNoLimit: boolean;
};

/** The arrow asks for the row's actions; the name, for a rename. */
export type EnvelopeActionsIntent = 'actions' | 'rename';

/** Draws what a row opens, anchored to whatever was pressed. */
export type EnvelopeActions = (args: {
  envelopeId: string;
  triggerRef: RefObject<HTMLButtonElement | null>;
  intent: EnvelopeActionsIntent;
  onClose: () => void;
}) => ReactNode;
