import React from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { TextOneLine } from '@actual-app/components/text-one-line';
import { theme } from '@actual-app/components/theme';
import { css, cx } from '@emotion/css';

/** The side of the drawing: made for a finger, or for a cell of the register. */
export const usePickerTileSize = () =>
  useResponsive().isNarrowWidth ? 42 : 24;

type PickerItemProps = ComponentPropsWithRef<'button'> & {
  tile: ReactNode;
  name: ReactNode;
  /** At the end of the line, in the few lists that say more than the name. */
  note?: ReactNode;
  highlighted?: boolean;
  embedded?: boolean;
};

/**
 * One choice of a list: its drawing and its name.
 *
 * It is a `<button>` and not a `<View>` because of WebKit: Downshift sets a
 * timer on mouse move, and on a touch screen a tap would otherwise wait for it
 * before it counts as a click.
 */
export function PickerItem({
  tile,
  name,
  note,
  highlighted,
  embedded,
  className,
  ...props
}: PickerItemProps) {
  const { isNarrowWidth } = useResponsive();
  return (
    <button
      type="button"
      className={cx(
        className,
        css({
          display: 'flex',
          alignItems: 'center',
          gap: isNarrowWidth ? 13 : 9,
          width: '100%',
          minHeight: isNarrowWidth ? 58 : 34,
          padding: isNarrowWidth ? '8px 6px' : '5px 9px',
          border: 'none',
          borderRadius: isNarrowWidth ? 16 : embedded ? 8 : 0,
          font: 'inherit',
          textAlign: 'left',
          color: highlighted
            ? theme.menuAutoCompleteItemTextHover
            : theme.menuAutoCompleteItemText,
          backgroundColor: highlighted
            ? theme.menuAutoCompleteBackgroundHover
            : 'transparent',
          ...(isNarrowWidth && { fontSize: 16.5, fontWeight: 600 }),
        }),
      )}
      data-highlighted={highlighted || undefined}
      {...props}
    >
      {tile}
      <TextOneLine style={{ flex: 1, minWidth: 0 }}>{name}</TextOneLine>
      {note && (
        <>
          {/* Not seen, but read: without it the two are one word. */}{' '}
          <Text style={{ flexShrink: 0 }}>{note}</Text>
        </>
      )}
    </button>
  );
}
