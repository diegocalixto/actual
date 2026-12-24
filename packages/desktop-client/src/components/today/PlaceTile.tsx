import React from 'react';
import { Link } from 'react-router';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import type { PlaceItem } from '#components/appshell/navigation';
import { FinancialText } from '#components/FinancialText';
import { Count, LIGHT } from '#components/kit/Badge';
import { PlaceArt } from '#components/kit/PlaceArt';
import { placeGround } from '#components/kit/places';
import { PrivacyFilter } from '#components/PrivacyFilter';
import { fittedFontSize } from '#components/v2lab/LabStyle';
import { formatMoneyShort } from '#insights/format';

/** What a button says besides its name: a figure, and what there is to see. */
export type PlaceFact = {
  /** `null` until it is known. */
  value: number | null;
  /** Written with its sign, where the direction is the news. */
  isSigned?: boolean;
  /** A few words under the figure. */
  phrase?: string | null;
  /** Lights the button: something there is worth going to see. */
  isLit?: boolean;
  /** How many answers are waited for, inside the light. */
  count?: number;
};

export function PlaceTile({
  item,
  fact,
}: {
  item: PlaceItem;
  fact: PlaceFact;
}) {
  const { value, isSigned = false, phrase, isLit = false, count = 0 } = fact;
  const figure =
    value === null
      ? '—'
      : `${isSigned && value > 0 ? '+' : ''}${formatMoneyShort(value)}`;

  return (
    <Link
      to={item.to}
      className={css({
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 10,
        minWidth: 0,
        padding: '18px 16px 15px',
        borderRadius: 24,
        color: '#ffffff',
        textDecoration: 'none',
        userSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
        backgroundImage: placeGround(item.id),
        transition: 'transform .14s cubic-bezier(.2, 0, 0, 1), filter .14s',
        '&:hover': { filter: 'brightness(1.08)' },
        '&:active': { transform: 'scale(.97)', filter: 'brightness(1.12)' },
      })}
    >
      <PlaceArt id={item.id} width={100} />
      <View style={{ minWidth: 0, containerType: 'inline-size' }}>
        <Text style={{ fontSize: 15, fontWeight: 600, opacity: 0.88 }}>
          {item.label}
        </Text>
        <FinancialText
          style={{
            marginTop: 1,
            fontSize: fittedFontSize({
              designSize: '25px',
              room: '100cqi',
              floor: '16px',
              letterSpacing: -0.8,
              figures: [figure],
            }),
            fontWeight: 720,
            letterSpacing: -0.8,
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
          }}
        >
          {value === null ? figure : <PrivacyFilter>{figure}</PrivacyFilter>}
        </FinancialText>
        {phrase && (
          <Text
            style={{
              overflow: 'hidden',
              marginTop: 3,
              fontSize: 13,
              fontWeight: 600,
              lineHeight: 1.3,
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              color: isLit ? '#ffe3a1' : 'rgba(255, 255, 255, 0.82)',
            }}
          >
            {phrase}
          </Text>
        )}
      </View>
      {isLit && count === 0 && (
        <View
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 19,
            right: 18,
            width: 11,
            height: 11,
            borderRadius: 999,
            backgroundColor: LIGHT,
            boxShadow: '0 0 0 5px rgba(255, 209, 102, 0.24)',
          }}
        />
      )}
      {count > 0 && (
        <View style={{ position: 'absolute', top: 13, right: 13 }}>
          <Count value={count} />
        </View>
      )}
    </Link>
  );
}
