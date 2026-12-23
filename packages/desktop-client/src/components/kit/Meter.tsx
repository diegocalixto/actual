import React from 'react';

import { View } from '@actual-app/components/view';

type MeterProps = {
  /** From 0 to 1; anything beyond is drawn full. */
  share: number;
  /** A mark on the track, from 0 to 1: what is usual, a limit. */
  mark?: number | null;
  color?: string;
  height?: number;
};

/** A share drawn as a bar. The figure is always printed beside it. */
export function Meter({
  share,
  mark = null,
  color = 'var(--kit-accent)',
  height = 6,
}: MeterProps) {
  const percent = (value: number) =>
    `${Math.min(100, Math.max(0, value * 100))}%`;
  return (
    <View
      aria-hidden="true"
      style={{
        position: 'relative',
        flexShrink: 0,
        height,
        borderRadius: 999,
        backgroundColor: 'rgba(150, 180, 215, 0.1)',
      }}
    >
      <View
        style={{
          height: '100%',
          // A sliver for anything above zero, so a small amount is not nothing.
          minWidth: share > 0 ? height : 0,
          width: percent(share),
          borderRadius: 999,
          backgroundColor: color,
          transition: 'width .3s ease',
        }}
      />
      {mark !== null && mark > 0 && mark <= 1 && (
        <View
          style={{
            position: 'absolute',
            left: percent(mark),
            top: -3,
            bottom: -3,
            width: 2,
            marginLeft: -1,
            borderRadius: 2,
            backgroundColor: 'var(--dfl-text-2)',
          }}
        />
      )}
    </View>
  );
}
