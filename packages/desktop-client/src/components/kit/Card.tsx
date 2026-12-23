import React, { useId } from 'react';
import type { ReactNode } from 'react';

import type { CSSProperties } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

type CardProps = {
  title?: ReactNode;
  /** At the end of the title's line: a figure or a link. */
  trailing?: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
};

/** A surface with a title. Rows go to the edges; anything else brings `CardBody`. */
export function Card({ title, trailing, children, style }: CardProps) {
  const titleId = useId();
  return (
    <View
      // Under its title's name, so what is inside can be told from the rest
      // without seeing the frame around it.
      {...(title && { role: 'group', 'aria-labelledby': titleId })}
      style={{
        flexShrink: 0,
        overflow: 'hidden',
        borderRadius: 'var(--kit-radius)',
        border: '1px solid var(--dfl-line)',
        backgroundColor: 'var(--kit-card)',
        ...style,
      }}
    >
      {title && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            padding: '15px 16px 11px',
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
              color: 'var(--dfl-text)',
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

export function CardBody({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <View style={{ padding: '4px 16px 16px', gap: 12, ...style }}>
      {children}
    </View>
  );
}

/** A sentence about what is above it, or what is missing. */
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
        padding: '2px 16px 16px',
        fontSize: 13,
        lineHeight: 1.45,
        color: 'var(--dfl-text-2)',
        ...style,
      }}
    >
      {children}
    </Text>
  );
}
