import React from 'react';
import type { ComponentPropsWithoutRef } from 'react';

import { Button } from '@actual-app/components/button';

import { LineIcon } from '#components/kit/LineIcon';

type BackButtonProps = Omit<
  ComponentPropsWithoutRef<typeof Button>,
  'children' | 'aria-label'
> & {
  /** Where it goes, in a word: the arrow says the rest. */
  label: string;
};

/** The way back at the start of the phone's header: one look on every page. */
export function BackButton({ label, style, ...props }: BackButtonProps) {
  return (
    <Button
      variant="bare"
      aria-label={label}
      style={{ width: 44, height: 44, padding: 0, ...style }}
      {...props}
    >
      <LineIcon name="back" size={27} weight={2.4} />
    </Button>
  );
}
