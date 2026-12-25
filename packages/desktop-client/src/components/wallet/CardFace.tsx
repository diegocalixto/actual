import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { cardBrandForAccount } from '#accounts/accountCardBrand';
import { Amount } from '#components/kit/Amount';
import { HeadChip, HeadFigure } from '#components/kit/PlaceHead';
import { useNavigate } from '#hooks/useNavigate';
import { hasBillDue } from '#insights/cardBill';
import { formatNearDay } from '#insights/format';
import type { WalletAccount } from '#insights/useInsights';

/** The bank's colours, on a card of our own drawing: no logo is copied. */
const FACES = {
  'itau-personnalite': 'linear-gradient(135deg, #474b54, #1d1f24 58%, #101114)',
  itau: 'linear-gradient(135deg, #cf6516, #a34400 62%, #7a3300)',
  nubank: 'linear-gradient(135deg, #9a3fe6, #6a16c2 58%, #4b0a92)',
} as const;
const PLAIN_FACE = 'linear-gradient(135deg, #51607d, #333e54 58%, #242c3d)';

/** Past this much of the limit, the next big purchase may not go through. */
const NEARLY_FULL = 0.8;

/**
 * A card, drawn as one: what it owes, by when, and how much of its limit that
 * takes. What the bank has still to list is told on the card's own page.
 */
export function CardFace({
  entry,
  today,
}: {
  entry: WalletAccount;
  today: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { account, balance, card } = entry;
  const brand = cardBrandForAccount(account.name);
  const isInFavor = balance !== null && balance > 0;

  return (
    <Button
      variant="bare"
      onPress={() => void navigate(`/accounts/${account.id}`)}
      className={css({
        display: 'block',
        flexShrink: 0,
        width: '100%',
        padding: '20px 22px',
        border: 0,
        borderRadius: 24,
        color: '#ffffff',
        textAlign: 'left',
        whiteSpace: 'normal',
        backgroundImage: brand ? FACES[brand] : PLAIN_FACE,
        transition: 'transform .14s cubic-bezier(.2, 0, 0, 1), filter .14s',
        '&[data-hovered]': { color: '#ffffff', filter: 'brightness(1.1)' },
        '&[data-pressed]': { color: '#ffffff', transform: 'scale(.98)' },
      })}
    >
      <View style={{ minHeight: 158, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text
            style={{
              flex: 1,
              minWidth: 0,
              overflow: 'hidden',
              fontSize: 17,
              fontWeight: 650,
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {account.name}
          </Text>
          {hasBillDue(card) && (
            <HeadChip icon="calendar" tone={card.isOverdue ? 'bad' : 'plain'}>
              {formatNearDay(card.dueDate, today, {
                today: t('hoje'),
                yesterday: t('ontem'),
                tomorrow: t('amanhã'),
              })}
            </HeadChip>
          )}
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            gap: 10,
            containerType: 'inline-size',
          }}
        >
          <HeadFigure
            value={balance === null ? null : Math.abs(balance)}
            size={36}
          />
          {isInFavor && (
            <Text style={{ fontSize: 15, fontWeight: 600 }}>
              {t('a seu favor')}
            </Text>
          )}
        </View>
        {card?.limit && card.limitUsed !== null ? (
          <View style={{ gap: 8 }}>
            <View
              aria-hidden="true"
              style={{
                height: 7,
                borderRadius: 999,
                backgroundColor: 'rgba(255, 255, 255, 0.22)',
              }}
            >
              <View
                style={{
                  width: `${card.limitUsed * 100}%`,
                  minWidth: card.owed > 0 ? 7 : 0,
                  height: '100%',
                  borderRadius: 999,
                  backgroundColor:
                    card.limitUsed > NEARLY_FULL ? '#ffd166' : '#ffffff',
                }}
              />
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                fontSize: 13.5,
                fontWeight: 550,
                opacity: 0.86,
              }}
            >
              <Text>
                {t('{{percent}}% do limite', {
                  percent: Math.round(card.limitUsed * 100),
                })}
              </Text>
              <Amount value={card.limit} isShort style={{ color: 'inherit' }} />
            </View>
          </View>
        ) : (
          <View />
        )}
      </View>
    </Button>
  );
}
