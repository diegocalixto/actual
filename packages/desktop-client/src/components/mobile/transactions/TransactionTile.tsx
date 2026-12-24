import React from 'react';

import { CategoryTile, IconTile } from '#components/kit/IconTile';
import type { Look } from '#components/kit/looks';

/** What a line is before it is read: a category, or a kind of movement. */
type TransactionKind = 'entry' | 'transfer' | 'split' | 'upcoming' | 'selected';

/**
 * Only a category brings a colour: money that moved between one's own accounts
 * was neither spent nor earned.
 */
const KIND_LOOKS: Record<Exclude<TransactionKind, 'entry'>, Look> = {
  transfer: { glyph: 'transfer', color: '#5c6b82' },
  split: { glyph: 'split', color: '#5c6b82' },
  upcoming: { glyph: 'calendar', color: '#5c6b82' },
  selected: { glyph: 'check', color: '#7a4bee' },
};

/** The drawing that opens a line of a register. */
export function TransactionTile({
  kind,
  category,
  size,
}: {
  kind: TransactionKind;
  category: { id: string; name: string } | null;
  size?: number;
}) {
  return kind === 'entry' ? (
    <CategoryTile
      id={category?.id ?? null}
      name={category?.name ?? null}
      size={size}
    />
  ) : (
    <IconTile look={KIND_LOOKS[kind]} size={size} />
  );
}
