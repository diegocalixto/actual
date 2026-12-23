import React from 'react';

import { View } from '@actual-app/components/view';

import { categoryHueVar } from '#components/v2lab/categoryHue';
import { iconForCategory } from '#components/v2lab/LabStyle';
import type { EntityIcon } from '#components/v2lab/LabStyle';

/** The glyph that opens a row: one hue, dark for the tile, bright for the icon. */
export function IconTile({
  Icon,
  hue = 'var(--dfl-hue-neutral)',
  size = 38,
}: {
  Icon: EntityIcon;
  hue?: string;
  size?: number;
}) {
  return (
    <View
      aria-hidden="true"
      style={{
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: 12,
        backgroundColor: `color-mix(in srgb, ${hue} 14%, transparent)`,
      }}
    >
      <Icon
        width={Math.round(size * 0.47)}
        height={Math.round(size * 0.47)}
        style={{ color: hue }}
      />
    </View>
  );
}

/** A category's own tile: the glyph from its name, the hue from its id. */
export function CategoryTile({
  id,
  name,
  size,
}: {
  id: string | null;
  name: string | null;
  size?: number;
}) {
  return (
    <IconTile
      Icon={iconForCategory(name ?? '')}
      hue={categoryHueVar(id)}
      size={size}
    />
  );
}
