import React from 'react';
import type { ReactNode } from 'react';

import { View } from '@actual-app/components/view';

import { placeGround } from './places';
import type { PlaceId } from './places';

/**
 * What sits on top of a table on the desktop: the name of the page and what
 * can be done to the lines under it, in the colour of its place. Thinner than
 * a `PlaceHead`, since a table wants the height.
 */
export function Band({
  place,
  lead,
  children,
}: {
  place: PlaceId;
  /** The name, and the figure where there is one. */
  lead: ReactNode;
  /** Marks and a search, at the end of the line. */
  children?: ReactNode;
}) {
  return (
    <View
      style={{
        flexShrink: 0,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '14px 24px',
        minHeight: 84,
        padding: '18px 16px 18px 26px',
        borderRadius: 26,
        color: '#ffffff',
        backgroundImage: placeGround(place),
      }}
    >
      <View style={{ flex: '1 1 300px', minWidth: 0, gap: 6 }}>{lead}</View>
      <View
        style={{
          flex: '0 1 auto',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          '& button': { minWidth: 44, minHeight: 44, borderRadius: 999 },
          '& button, & button[data-hovered], & button[data-pressed]': {
            color: 'inherit',
          },
          '& button[data-hovered]': {
            backgroundColor: 'rgba(255, 255, 255, 0.14)',
          },
        }}
      >
        {children}
      </View>
    </View>
  );
}
