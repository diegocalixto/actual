import React from 'react';
import type { ComponentProps, ReactNode } from 'react';

import { Button } from '@actual-app/components/button';
import { css } from '@emotion/css';

type KitButtonProps = {
  /** `solid` for the one thing to do, `soft` for the rest, `link` for a way on. */
  look?: 'solid' | 'soft' | 'link';
  size?: 'normal' | 'small';
  isDisabled?: boolean;
  onPress: () => void;
  'aria-label'?: string;
  'aria-pressed'?: boolean;
  buttonRef?: ComponentProps<typeof Button>['ref'];
  children: ReactNode;
};

const LOOKS = {
  solid: {
    color: '#ffffff',
    backgroundColor: 'var(--kit-accent-bold)',
    '&[data-hovered]': {
      color: '#ffffff',
      backgroundColor: '#7a56f2',
    },
  },
  soft: {
    color: 'var(--dfl-text)',
    backgroundColor: 'rgba(150, 180, 215, 0.1)',
    '&[data-hovered]': {
      color: 'var(--dfl-text)',
      backgroundColor: 'rgba(150, 180, 215, 0.16)',
    },
  },
  link: {
    color: 'var(--kit-accent)',
    backgroundColor: 'transparent',
    '&[data-hovered]': {
      color: 'var(--kit-accent)',
      backgroundColor: 'var(--kit-accent-soft)',
    },
  },
} as const;

export function KitButton({
  look = 'soft',
  size = 'normal',
  isDisabled,
  onPress,
  buttonRef,
  children,
  ...aria
}: KitButtonProps) {
  return (
    <Button
      ref={buttonRef}
      variant="bare"
      isDisabled={isDisabled}
      onPress={onPress}
      className={css({
        flexShrink: 0,
        gap: 7,
        minHeight: size === 'small' ? 32 : 44,
        padding: size === 'small' ? '0 12px' : '0 16px',
        borderRadius: 999,
        border: 0,
        fontSize: size === 'small' ? 13 : 14.5,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        transition: 'background-color .12s ease',
        ...LOOKS[look],
        // Without a ground, the text is the edge the eye lines up.
        ...(look === 'link' && { marginRight: size === 'small' ? -12 : -16 }),
        '&[data-pressed]': { opacity: 0.8 },
        '&[data-disabled]': { opacity: 0.45 },
      })}
      {...aria}
    >
      {children}
    </Button>
  );
}
