import React from 'react';

import {
  SvgLeftArrow2,
  SvgRightArrow2,
  SvgSplit,
} from '@actual-app/components/icons/v0';
import { SvgCalendar } from '@actual-app/components/icons/v1';

import { CategoryTile, IconTile } from '#components/kit/IconTile';

/** What a line is before it is read: a category, or a kind of movement. */
export type TransactionKind =
  | 'entry'
  | 'sent'
  | 'received'
  | 'split'
  | 'upcoming';

const KIND_ICONS = {
  sent: SvgRightArrow2,
  received: SvgLeftArrow2,
  split: SvgSplit,
  upcoming: SvgCalendar,
};

type TransactionTileProps = {
  kind: TransactionKind;
  category: { id: string; name: string } | null;
};

/**
 * The glyph that opens a line of a register. Only a category brings a colour:
 * money that moved between one's own accounts — `sent` to another, `received`
 * from it — was neither spent nor earned.
 */
export function TransactionTile({ kind, category }: TransactionTileProps) {
  return kind === 'entry' ? (
    <CategoryTile
      id={category?.id ?? null}
      name={category?.name ?? null}
      size={36}
    />
  ) : (
    <IconTile Icon={KIND_ICONS[kind]} size={36} />
  );
}
