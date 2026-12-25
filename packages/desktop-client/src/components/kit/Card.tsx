import React, { useId } from 'react';
import type { ReactNode } from 'react';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import type { CSSProperties } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

type CardProps = {
  title?: ReactNode;
  /** At the end of the title's line: a figure or a switch. */
  trailing?: ReactNode;
  children: ReactNode;
};

/**
 * A group of rows under a title. On a phone the ground is the frame: a box
 * around every list would be one more thing to look at, and takes the width
 * the names need. The desktop, with several side by side, gives each a surface.
 */
export function Card({ title, trailing, children }: CardProps) {
  const { isNarrowWidth } = useResponsive();
  const titleId = useId();
  return (
    <View
      // Under its title's name, so what is inside can be told from the rest
      // without seeing where it starts.
      {...(title && { role: 'group', 'aria-labelledby': titleId })}
      style={{
        flexShrink: 0,
        ...(!isNarrowWidth && {
          padding: title ? '18px 10px 12px' : '10px',
          borderRadius: 'var(--kit-radius)',
          backgroundColor: 'var(--kit-card)',
        }),
      }}
    >
      {title && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            minHeight: 34,
            padding: isNarrowWidth ? '0 4px 4px' : '0 12px 6px',
          }}
        >
          <h2
            id={titleId}
            style={{
              flex: 1,
              minWidth: 0,
              margin: 0,
              fontSize: 15,
              fontWeight: 650,
              letterSpacing: -0.1,
              color: 'var(--dfl-text-2)',
            }}
          >
            {title}
          </h2>
          {trailing}
        </View>
      )}
      {children}
    </View>
  );
}

/** A sentence where there is nothing to list. */
export function CardNote({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <Text
      style={{
        display: 'block',
        padding: '6px 12px 14px',
        fontSize: 14.5,
        lineHeight: 1.45,
        color: 'var(--dfl-text-2)',
        ...style,
      }}
    >
      {children}
    </Text>
  );
}
