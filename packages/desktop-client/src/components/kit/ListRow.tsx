import React from 'react';
import type { ReactNode } from 'react';

import { Button } from '@actual-app/components/button';
import { SvgCheveronRight } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

type ListRowProps = {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** The figure at the end of the line. */
  value?: ReactNode;
  /** Under the figure. */
  note?: ReactNode;
  /** Under both, the whole width: a meter, a list. */
  footer?: ReactNode;
  onPress?: () => void;
  /** For a row that opens a list below itself. */
  isExpanded?: boolean;
  'aria-label'?: string;
  /** Indented, one level into an open row. */
  isNested?: boolean;
};

const rowClass = (isInteractive: boolean, isNested: boolean) =>
  css({
    display: 'block',
    width: '100%',
    flexShrink: 0,
    padding: isNested ? '10px 16px 10px 30px' : '12px 16px',
    borderRadius: 0,
    border: 0,
    borderTop: '1px solid var(--dfl-line)',
    backgroundColor: 'transparent',
    color: 'var(--dfl-text)',
    textAlign: 'left',
    whiteSpace: 'normal',
    fontWeight: 400,
    WebkitTapHighlightColor: 'transparent',
    transition: 'background-color .12s ease',
    '&:first-of-type': { borderTopColor: 'var(--dfl-line)' },
    ...(isInteractive && {
      cursor: 'pointer',
      '&[data-hovered]': { backgroundColor: 'var(--dfl-inset)' },
      '&[data-pressed]': { backgroundColor: 'rgba(150, 180, 215, 0.1)' },
    }),
  });

const LINE = { flexDirection: 'row', alignItems: 'baseline', gap: 10 } as const;

/**
 * One line of a list: what it is, what it came to, and where it leads.
 *
 * The name gives way to the figure, never the other way round: a name cut
 * short is still recognized, and half an amount is a wrong amount.
 */
export function ListRow({
  leading,
  title,
  subtitle,
  value,
  note,
  footer,
  onPress,
  isExpanded,
  'aria-label': ariaLabel,
  isNested = false,
}: ListRowProps) {
  const content = (
    <View style={{ gap: 9 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {leading}
        {/* Two lines, each sharing its own width: a long amount above does
            not take room from the sentence below it. */}
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <View style={LINE}>
            <Text
              style={{
                flex: 1,
                minWidth: 0,
                fontSize: isNested ? 14 : 15,
                fontWeight: isNested ? 450 : 550,
                lineHeight: 1.3,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {title}
            </Text>
            {value}
          </View>
          {(subtitle || note) && (
            <View style={LINE}>
              <Text
                style={{
                  flex: 1,
                  minWidth: 0,
                  fontSize: 12.5,
                  lineHeight: 1.35,
                  color: 'var(--dfl-text-2)',
                }}
              >
                {subtitle}
              </Text>
              {note && (
                <Text
                  style={{
                    flexShrink: 0,
                    fontSize: 12,
                    color: 'var(--dfl-text-3)',
                  }}
                >
                  {note}
                </Text>
              )}
            </View>
          )}
        </View>
        {onPress && (
          <SvgCheveronRight
            aria-hidden="true"
            width={16}
            height={16}
            style={{
              flexShrink: 0,
              marginLeft: -4,
              color: 'var(--dfl-text-3)',
              transform: isExpanded ? 'rotate(90deg)' : undefined,
              transition: 'transform .15s ease',
            }}
          />
        )}
      </View>
      {footer}
    </View>
  );

  return onPress ? (
    <Button
      variant="bare"
      aria-label={ariaLabel}
      aria-expanded={isExpanded}
      onPress={onPress}
      className={rowClass(true, isNested)}
    >
      {content}
    </Button>
  ) : (
    <View className={rowClass(false, isNested)}>{content}</View>
  );
}
