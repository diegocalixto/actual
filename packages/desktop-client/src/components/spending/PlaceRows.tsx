import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { IconTile } from '#components/kit/IconTile';
import { ListRow } from '#components/kit/ListRow';
import { lookForMerchant } from '#components/kit/looks';
import { useOpenEntry } from '#hooks/useOpenEntry';
import type { Entry } from '#insights/entries';
import { formatNearDay } from '#insights/format';
import type { PlaceSpending } from '#insights/spending';

/** Long lists open on what matters; the tail is one tap away. */
const PLACES_SHOWN = 8;

type PlaceRowsProps = {
  places: readonly PlaceSpending[];
  today: string;
  nameOf: (categoryId: string) => string | null;
};

/** The shops and the people the money went to, each opening into its entries. */
export function PlaceRows({ places, today, nameOf }: PlaceRowsProps) {
  const { t } = useTranslation();
  const [isComplete, setIsComplete] = useState(false);
  const shown = isComplete ? places : places.slice(0, PLACES_SHOWN);
  return (
    <>
      {shown.map(place => (
        <PlaceRow
          key={place.key}
          place={place}
          today={today}
          nameOf={nameOf}
          isOpenAtFirst={places.length === 1}
        />
      ))}
      {shown.length < places.length && (
        <ListRow
          isNested
          title={t('Ver os outros {{others}}', {
            others: places.length - shown.length,
          })}
          onPress={() => setIsComplete(true)}
        />
      )}
    </>
  );
}

function PlaceRow({
  place,
  today,
  nameOf,
  isOpenAtFirst,
}: {
  place: PlaceSpending;
  today: string;
  nameOf: PlaceRowsProps['nameOf'];
  isOpenAtFirst: boolean;
}) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(isOpenAtFirst);
  const times = place.entries.length;
  const category = place.entries[0]?.category ?? null;
  return (
    <View style={{ flexShrink: 0 }}>
      <ListRow
        leading={
          <IconTile
            look={lookForMerchant(place.name, {
              id: category,
              name: category === null ? '' : nameOf(category),
            })}
          />
        }
        title={place.name ?? t('Sem nome')}
        subtitle={
          times > 1 ? <Text>{t('{{times}} vezes', { times })}</Text> : undefined
        }
        value={<Amount value={place.amount} isBare />}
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
    <>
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
              isBare
              tone={entry.amount > 0 ? 'good' : 'soft'}
            />
          }
          onPress={() => openEntry(entry)}
        />
      ))}
    </>
  );
}
