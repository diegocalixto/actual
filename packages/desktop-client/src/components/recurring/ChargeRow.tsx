import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { Badge } from '#components/kit/Badge';
import { DueDay } from '#components/kit/DueDay';
import { IconTile } from '#components/kit/IconTile';
import { ListRow } from '#components/kit/ListRow';
import { lookForMerchant } from '#components/kit/looks';
import { EntryRows } from '#components/spending/PlaceRows';
import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { formatDay, formatMoney } from '#insights/format';
import type { RecurringCharge } from '#insights/recurring';

import { ChargeNameField } from './ChargeNameField';

/**
 * A charge that repeats: what it is, when it comes and what it costs. What is
 * out of the ordinary is a mark beside the day, and is said in full once the
 * row is open, with the charges themselves.
 */
export function ChargeRow({
  charge,
  categoryName,
  accountName,
  today,
}: {
  charge: RecurringCharge;
  categoryName: string | null;
  accountName: (accountId: string) => string;
  today: string;
}) {
  const { t } = useTranslation();
  const isPrivate = usePrivacyMode();
  const [isOpen, setIsOpen] = useState(false);
  const isStopped = charge.status === 'stopped';
  // What a charge that stopped used to cost is of no use to anyone.
  const previousAmount = isStopped ? null : charge.previousAmount;
  const hasRisen = previousAmount !== null && charge.amount > previousAmount;
  const before =
    previousAmount === null || isPrivate ? null : formatMoney(previousAmount);
  const priceNote =
    previousAmount === null
      ? null
      : before === null
        ? hasRisen
          ? t('Subiu')
          : t('Baixou')
        : hasRisen
          ? t('Subiu, era {{before}}', { before })
          : t('Baixou, era {{before}}', { before });
  const doubledNote = charge.isDoubled ? t('Cobrada em dois cartões') : null;
  const newNote = charge.status === 'new' ? t('Começou agora') : null;
  const notes = [
    charge.isLate && !isStopped ? t('Ainda não apareceu no banco') : null,
    priceNote,
    doubledNote &&
      `${doubledNote}, ${t('esta no {{card}}', {
        card: accountName(charge.account),
      })}`,
    newNote,
    charge.billedBy &&
      t('Cobrada por {{company}}', { company: charge.billedBy }),
  ].filter(Boolean);

  return (
    <View style={{ flexShrink: 0, opacity: isStopped && !isOpen ? 0.62 : 1 }}>
      <ListRow
        leading={
          <IconTile
            look={lookForMerchant(charge.name, {
              id: charge.category,
              name: categoryName,
            })}
          />
        }
        title={charge.name ?? t('Sem nome')}
        subtitle={
          isStopped ? (
            <Text>
              {t('última {{day}}', { day: formatDay(charge.lastDate) })}
            </Text>
          ) : (
            <>
              <DueDay
                date={charge.nextDate}
                today={today}
                isLate={charge.isLate}
              />
              {priceNote && (
                <Badge
                  icon={hasRisen ? 'up' : 'down'}
                  tone={hasRisen ? 'warn' : 'good'}
                  label={priceNote}
                />
              )}
              {doubledNote && <Badge label={doubledNote}>2×</Badge>}
              {newNote && (
                <Badge tone="accent" label={newNote}>
                  {t('nova')}
                </Badge>
              )}
            </>
          )
        }
        value={<Amount value={charge.amount} isBare />}
        isExpanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
      />
      {isOpen && (
        <>
          {notes.length > 0 && (
            <Text
              style={{
                display: 'block',
                padding: '0 12px 8px 68px',
                fontSize: 14,
                lineHeight: 1.45,
                color: 'var(--dfl-text-2)',
              }}
            >
              {notes.join('. ')}.
            </Text>
          )}
          <ChargeNameField charge={charge} />
          <EntryRows
            entries={charge.charges}
            today={today}
            accountName={accountName}
          />
        </>
      )}
    </View>
  );
}
