import React from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { Button } from '@actual-app/components/button';
import { SvgCheveronLeft } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';

type BackButtonProps = Omit<
  ComponentPropsWithoutRef<typeof Button>,
  'children'
> & {
  /** Where it goes, in a word. */
  children: ReactNode;
};

/** The way back at the start of the phone's header: one look on every page. */
export function BackButton({ children, style, ...props }: BackButtonProps) {
  return (
    <Button
      variant="bare"
      style={{
        gap: 2,
        minHeight: 44,
        padding: '0 10px 0 6px',
        ...style,
      }}
      {...props}
    >
      <SvgCheveronLeft width={22} height={22} aria-hidden="true" />
      <Text style={{ fontSize: 15.5, fontWeight: 500 }}>{children}</Text>
    </Button>
  );
}
