import React from 'react';
import type { ReactNode } from 'react';

import { AnimatedLoading } from '@actual-app/components/icons/AnimatedLoading';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

/** In place of a list with no lines: that it is loading, or why it is empty. */
export function EmptyList({
  isLoading,
  children,
}: {
  isLoading: boolean;
  children: ReactNode;
}) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        padding: '64px 32px',
      }}
    >
      {isLoading ? (
        <AnimatedLoading style={{ width: 25, height: 25 }} />
      ) : (
        <Text
          style={{
            fontSize: 16,
            lineHeight: 1.45,
            textAlign: 'center',
            color: 'var(--dfl-text-2)',
          }}
        >
          {children}
        </Text>
      )}
    </View>
  );
}
