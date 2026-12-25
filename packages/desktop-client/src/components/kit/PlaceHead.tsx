import React from 'react';
import type { ComponentProps, ReactNode } from 'react';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { styles } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { Tooltip } from '@actual-app/components/tooltip';
import { View } from '@actual-app/components/view';
import { css, keyframes } from '@emotion/css';

import { FinancialText } from '#components/FinancialText';
import { PrivacyFilter } from '#components/PrivacyFilter';
import {
  currencySymbol,
  fittedFontSize,
  formatDigits,
} from '#components/v2lab/LabStyle';

import { LineIcon } from './LineIcon';
import type { LineIconName } from './LineIcon';
import { PLACE_COLORS, placeGround } from './places';
import type { PlaceId } from './places';

/**
 * The top of a screen, in the colour of the button that opened it: the one
 * figure the screen is about, and little else. On a phone it goes on from the
 * bar above it, edge to edge; on the desktop it is a panel with the title.
 */
export function PlaceHead({
  place,
  title,
  aside,
  children,
}: {
  place: PlaceId;
  title: string;
  /** Beside the figure on the desktop, under it on a phone. */
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const { isNarrowWidth } = useResponsive();
  const { top, bottom } = PLACE_COLORS[place];

  if (isNarrowWidth) {
    return (
      <View
        data-testid="place-head"
        style={{
          flexShrink: 0,
          gap: 18,
          padding: children || aside ? '4px 20px 24px' : '0 0 14px',
          borderRadius: '0 0 28px 28px',
          color: '#ffffff',
          // Straight down, so its first line is the bar's own colour.
          backgroundImage: `linear-gradient(${top}, ${bottom})`,
        }}
      >
        {children && (
          <View style={{ gap: 11, containerType: 'inline-size' }}>
            {children}
          </View>
        )}
        {aside}
      </View>
    );
  }

  return (
    <View
      data-testid="place-head"
      style={{
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 32,
        // A page with nothing to say up here has a name and no more.
        minHeight: children ? 168 : 84,
        padding: '22px 34px',
        borderRadius: 28,
        color: '#ffffff',
        backgroundImage: placeGround(place),
      }}
    >
      <View
        style={{ flex: 1, minWidth: 0, gap: 12, containerType: 'inline-size' }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: 18,
            fontWeight: 650,
            letterSpacing: -0.2,
          }}
        >
          {title}
        </h1>
        {children}
      </View>
      {aside}
    </View>
  );
}

/** The figure a screen is about, as large as its line lets it be. */
export function HeadFigure({
  value,
  size = 44,
  color = 'inherit',
}: {
  /** `null` until it is known: a dash then, since zero would be an answer. */
  value: number | null;
  size?: number;
  color?: string;
}) {
  const digits = value === null ? '—' : formatDigits(Math.abs(value));
  const symbolSize = Math.round(size * 0.5);
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7, color }}
    >
      {value !== null && (
        <Text
          style={{
            flexShrink: 0,
            fontSize: symbolSize,
            fontWeight: 650,
            opacity: 0.85,
          }}
        >
          {value < 0 ? `−${currencySymbol()}` : currencySymbol()}
        </Text>
      )}
      <FinancialText
        style={{
          fontSize: fittedFontSize({
            designSize: `${size}px`,
            room: `100cqi - ${symbolSize * 2 + 12}px`,
            floor: '22px',
            letterSpacing: -1.6,
            figures: [digits],
          }),
          fontWeight: 740,
          letterSpacing: -1.6,
          lineHeight: 1.05,
          whiteSpace: 'nowrap',
        }}
      >
        {value === null ? digits : <PrivacyFilter>{digits}</PrivacyFilter>}
      </FinancialText>
    </View>
  );
}

const CHIP_TONES = {
  plain: { color: 'inherit', backgroundColor: 'rgba(255, 255, 255, 0.17)' },
  warn: { color: '#352200', backgroundColor: '#ffd166' },
  bad: { color: '#ffffff', backgroundColor: '#c8322b' },
} as const;

/** A short fact under the figure: a mark and a few words. */
export function HeadChip({
  icon,
  tone = 'plain',
  onPress,
  children,
}: {
  icon?: LineIconName;
  tone?: keyof typeof CHIP_TONES;
  /** Where the fact asks for something, the chip is the way to it. */
  onPress?: () => void;
  children: ReactNode;
}) {
  const look = {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexShrink: 0,
    gap: 6,
    maxWidth: '100%',
    minHeight: 30,
    padding: '4px 12px',
    borderRadius: 999,
    fontSize: 14,
    fontWeight: 600,
    textAlign: 'left',
    ...CHIP_TONES[tone],
  } as const;
  const content = (
    <>
      {icon && <LineIcon name={icon} size={15} weight={2.8} />}
      <Text>{children}</Text>
    </>
  );

  return onPress ? (
    <Button
      variant="bare"
      onPress={onPress}
      className={css({
        ...look,
        border: 0,
        minHeight: 38,
        '&[data-hovered], &[data-pressed]': {
          ...CHIP_TONES[tone],
          filter: 'brightness(1.08)',
        },
      })}
    >
      {content}
      <LineIcon name="next" size={15} weight={2.8} />
    </Button>
  ) : (
    <View style={look}>{content}</View>
  );
}

const turn = keyframes({ to: { transform: 'rotate(360deg)' } });

/** A mark that does something, in a bar or on a colour. */
export function IconButton({
  icon,
  label,
  isBusy = false,
  isDisabled = false,
  text,
  onPress,
}: {
  icon: LineIconName;
  /** What it does, for whoever does not see the mark. */
  label: string;
  isBusy?: boolean;
  isDisabled?: boolean;
  /** Beside the mark, where the mark alone would not say enough. */
  text?: string;
  /** Left out where the button only opens what is around it. */
  onPress?: () => void;
}) {
  return (
    <Button
      variant="bare"
      aria-label={label}
      isDisabled={isDisabled}
      onPress={onPress}
      className={css({
        flexShrink: 0,
        gap: 7,
        minWidth: 44,
        minHeight: 44,
        padding: text ? '0 10px' : 0,
        border: 0,
        borderRadius: 999,
        color: 'inherit',
        fontSize: 14,
        fontWeight: 600,
        '&[data-hovered], &[data-pressed]': {
          color: 'inherit',
          backgroundColor: 'rgba(255, 255, 255, 0.14)',
        },
        '&[data-disabled]': { color: 'inherit', opacity: 0.6 },
        // The phone's bar paints all that is in it; the mark goes with its text.
        '& svg, & svg *': { color: 'inherit' },
        '& svg': isBusy ? { animation: `${turn} 1.4s linear infinite` } : {},
      })}
    >
      {text}
      <LineIcon name={icon} size={23} />
    </Button>
  );
}

/** The same mark on the desktop, which says what it does under the pointer. */
export function HintedButton({
  hint,
  ...props
}: ComponentProps<typeof IconButton> & { hint?: string }) {
  return (
    <Tooltip
      placement="bottom"
      style={{ ...styles.tooltip, padding: '6px 10px' }}
      content={hint ?? props.label}
    >
      <IconButton {...props} />
    </Tooltip>
  );
}
