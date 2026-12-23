import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { SvgStoreFront } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { CategoryTile, IconTile } from '#components/kit/IconTile';
import { ListRow } from '#components/kit/ListRow';
import { Meter } from '#components/kit/Meter';
import { categoryHueVar } from '#components/v2lab/categoryHue';
import { useOpenEntry } from '#hooks/useOpenEntry';
import { usePrivacyMode } from '#hooks/usePrivacyMode';
import type { Entry } from '#insights/entries';
import { formatMoneyShort, formatNearDay } from '#insights/format';
import type { MonthSpending, PlaceSpending, Usual } from '#insights/spending';

type SpendingListProps = {
  spending: MonthSpending;
  usual: Usual | null;
  grouping: 'categories' | 'places';
  today: string;
  openCategory: string | null;
  onOpenCategory: (category: string | null) => void;
};

/** A category this far above the usual, and by this much, is worth saying. */
const NOTABLE_SHARE = 0.25;
const NOTABLE_AMOUNT = 5000;
/** Long lists open on what matters; the tail is one tap away. */
const PLACES_SHOWN = 15;

export function SpendingList({
  spending,
  usual,
  grouping,
  today,
  openCategory,
  onOpenCategory,
}: SpendingListProps) {
  const { t } = useTranslation();
  const [isComplete, setIsComplete] = useState(false);

  if (grouping === 'places') {
    const places = isComplete
      ? spending.places
      : spending.places.slice(0, PLACES_SHOWN);
    return (
      <>
        {places.map(place => (
          <PlaceRow
            key={place.key}
            place={place}
            biggest={spending.places[0]?.amount ?? 0}
            today={today}
          />
        ))}
        {places.length < spending.places.length && (
          <ListRow
            title={t('Ver os outros {{others}}', {
              others: spending.places.length - places.length,
            })}
            onPress={() => setIsComplete(true)}
          />
        )}
      </>
    );
  }

  const biggest = spending.categories[0]?.amount ?? 0;
  return (
    <>
      {spending.categories.map(category => {
        const isOpen = openCategory === category.id;
        const share = category.amount / Math.max(1, spending.totals.spending);
        return (
          <View key={category.id} style={{ flexShrink: 0 }}>
            <ListRow
              leading={<CategoryTile id={category.id} name={category.name} />}
              title={category.name ?? t('Sem categoria')}
              subtitle={
                <Difference
                  spent={category.amount}
                  usual={
                    usual ? (usual.byCategory.get(category.id) ?? 0) : null
                  }
                />
              }
              value={
                <Amount
                  value={category.amount}
                  style={{ fontSize: 15, fontWeight: 600 }}
                />
              }
              note={formatShare(share)}
              footer={
                <View style={{ paddingLeft: 50 }}>
                  <Meter
                    share={category.amount / biggest}
                    color={categoryHueVar(category.id)}
                    height={5}
                  />
                </View>
              }
              isExpanded={isOpen}
              onPress={() => onOpenCategory(isOpen ? null : category.id)}
            />
            {isOpen &&
              category.places.map(place => (
                <PlaceRow
                  key={place.key}
                  place={place}
                  today={today}
                  isNested
                  isOpenAtFirst={category.places.length === 1}
                />
              ))}
          </View>
        );
      })}
      {spending.credits.map(credit => (
        <ListRow
          key={credit.id}
          leading={<CategoryTile id={credit.id} name={credit.name} />}
          title={credit.name ?? t('Sem categoria')}
          subtitle={<Trans>Voltou mais do que saiu</Trans>}
          value={
            <Amount
              value={-credit.amount}
              tone="good"
              isSigned
              style={{ fontSize: 15, fontWeight: 600 }}
            />
          }
        />
      ))}
    </>
  );
}

function formatShare(share: number): string {
  const percent = Math.round(share * 100);
  return percent < 1 ? '<1%' : `${percent}%`;
}

function Difference({ spent, usual }: { spent: number; usual: number | null }) {
  const { t } = useTranslation();
  const isPrivate = usePrivacyMode();
  if (usual === null) {
    return null;
  }
  const difference = spent - usual;
  const isNotable =
    Math.abs(difference) >= NOTABLE_AMOUNT &&
    Math.abs(difference) >= Math.max(usual, 1) * NOTABLE_SHARE;
  if (!isNotable) {
    return <Trans>Como sempre</Trans>;
  }
  const amount = isPrivate ? '•••' : formatMoneyShort(Math.abs(difference));
  return (
    <Text
      style={{
        color: difference > 0 ? 'var(--kit-warn)' : 'var(--dfl-positive)',
      }}
    >
      {difference > 0
        ? t('{{amount}} acima do normal', { amount })
        : t('{{amount}} abaixo do normal', { amount })}
    </Text>
  );
}

function PlaceRow({
  place,
  biggest,
  today,
  isNested = false,
  isOpenAtFirst = false,
}: {
  place: PlaceSpending;
  biggest?: number;
  today: string;
  isNested?: boolean;
  isOpenAtFirst?: boolean;
}) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(isOpenAtFirst);
  const times = place.entries.length;
  return (
    <View style={{ flexShrink: 0 }}>
      <ListRow
        isNested={isNested}
        leading={isNested ? undefined : <IconTile Icon={SvgStoreFront} />}
        title={place.name ?? t('Sem nome')}
        subtitle={times === 1 ? t('1 vez') : t('{{times}} vezes', { times })}
        value={
          <Amount
            value={place.amount}
            style={{ fontSize: isNested ? 14 : 15, fontWeight: 600 }}
          />
        }
        footer={
          biggest ? (
            <View style={{ paddingLeft: 50 }}>
              <Meter share={place.amount / biggest} height={5} />
            </View>
          ) : undefined
        }
        isExpanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
      />
      {isOpen && <EntryRows entries={place.entries} today={today} />}
    </View>
  );
}

export function EntryRows({
  entries,
  today,
  accountName,
}: {
  entries: readonly Entry[];
  today: string;
  /** Given where the account is part of the answer. */
  accountName?: (accountId: string) => string;
}) {
  const { t } = useTranslation();
  const openEntry = useOpenEntry();
  return (
    <View
      style={{
        flexShrink: 0,
        backgroundColor: 'rgba(3, 6, 11, 0.45)',
      }}
    >
      {entries.map(entry => (
        <ListRow
          key={entry.id}
          isNested
          title={formatNearDay(entry.date, today, {
            today: t('Hoje'),
            yesterday: t('Ontem'),
            tomorrow: t('Amanhã'),
          })}
          subtitle={accountName?.(entry.account)}
          value={
            <Amount
              value={-entry.amount}
              tone={entry.amount > 0 ? 'good' : 'soft'}
              style={{ fontSize: 14, fontWeight: 550 }}
            />
          }
          onPress={() => openEntry(entry)}
        />
      ))}
    </View>
  );
}
