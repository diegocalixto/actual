import React from 'react';
import type { ReactNode } from 'react';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

type ListRowProps = {
  leading?: ReactNode;
  title: ReactNode;
  /** Under the name, and only where it adds to it: a day, a warning. */
  subtitle?: ReactNode;
  /** The figure at the end of the line. */
  value?: ReactNode;
  onPress?: () => void;
  /** For a row that opens a list below itself. */
  isExpanded?: boolean;
  'aria-label'?: string;
  /** One level into an open row: smaller, and in line with its name. */
  isNested?: boolean;
};

/** The drawing and the space after it: where a nested line starts. */
const INDENT = 64;

const rowClass = (isInteractive: boolean, isNested: boolean, edge: number) =>
  css({
    display: 'block',
    width: '100%',
    flexShrink: 0,
    padding: isNested
      ? `10px ${edge}px 10px ${edge + INDENT}px`
      : `9px ${edge}px`,
    borderRadius: 18,
    border: 0,
    backgroundColor: 'transparent',
    color: 'var(--dfl-text)',
    textAlign: 'left',
    whiteSpace: 'normal',
    fontWeight: 400,
    WebkitTapHighlightColor: 'transparent',
    transition: 'background-color .12s ease',
    ...(isInteractive && {
      cursor: 'pointer',
      '&[data-hovered]': { backgroundColor: 'var(--dfl-inset)' },
      '&[data-pressed]': { backgroundColor: 'rgba(150, 180, 215, 0.12)' },
    }),
  });

/**
 * What is on a line: a drawing, a name and a figure.
 *
 * The name gives way to the figure, never the other way round: a name cut
 * short is still recognized, and half an amount is a wrong amount.
 */
export function RowContent({
  leading,
  title,
  subtitle,
  value,
  isNested = false,
}: Pick<
  ListRowProps,
  'leading' | 'title' | 'subtitle' | 'value' | 'isNested'
>) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
      }}
    >
      {leading}
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text
          style={{
            fontSize: isNested ? 15 : 16.5,
            fontWeight: isNested ? 500 : 600,
            lineHeight: 1.3,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '3px 7px',
              fontSize: 13.5,
              lineHeight: 1.35,
              color: 'var(--dfl-text-2)',
            }}
          >
            {subtitle}
          </View>
        )}
      </View>
      {value && (
        <Text
          style={{
            flexShrink: 0,
            fontSize: isNested ? 15 : 17,
            fontWeight: isNested ? 550 : 650,
            letterSpacing: -0.2,
          }}
        >
          {value}
        </Text>
      )}
    </View>
  );
}

/** One line of a list, pressed where it leads somewhere. */
export function ListRow({
  leading,
  title,
  subtitle,
  value,
  onPress,
  isExpanded,
  'aria-label': ariaLabel,
  isNested = false,
}: ListRowProps) {
  const { isNarrowWidth } = useResponsive();
  const edge = isNarrowWidth ? 4 : 12;
  const content = (
    <RowContent
      leading={leading}
      title={title}
      subtitle={subtitle}
      value={value}
      isNested={isNested}
    />
  );

  return onPress ? (
    <Button
      variant="bare"
      aria-label={ariaLabel}
      aria-expanded={isExpanded}
      onPress={onPress}
      className={rowClass(true, isNested, edge)}
    >
      {content}
    </Button>
  ) : (
    <View className={rowClass(false, isNested, edge)}>{content}</View>
  );
}
