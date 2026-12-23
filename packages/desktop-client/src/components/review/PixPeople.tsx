import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { SvgUser } from '@actual-app/components/icons/v1';
import { send } from '@actual-app/core/platform/client/connection';
import { hintResolver } from '@actual-app/core/shared/autopilot/category-hints';
import { readMerchant } from '@actual-app/core/shared/autopilot/merchants';

import { Amount } from '#components/kit/Amount';
import { Card, CardNote } from '#components/kit/Card';
import { IconTile } from '#components/kit/IconTile';
import { ListRow } from '#components/kit/ListRow';
import { useCategories } from '#hooks/useCategories';
import type { Entry } from '#insights/entries';
import type { Ledger } from '#insights/useInsights';

import { useCategoryPicker } from './useCategoryPicker';

const SHOWN = 5;
/** Someone paid once or little is not a habit worth a name. */
const MIN_TOTAL = 10_000;
const MIN_TIMES = 3;

type Person = {
  key: string;
  name: string;
  total: number;
  entries: Entry[];
};

/**
 * Pix to people. The bank only knows who received it, so this is the one part
 * of the spending nobody but the user can explain: one answer here says what
 * every Pix to that person is, and keeps saying it.
 */
export function PixPeople({
  ledger,
  onAnswered,
}: {
  ledger: Ledger;
  onAnswered: () => void;
}) {
  const { t } = useTranslation();
  const pickCategory = useCategoryPicker();
  const [isComplete, setIsComplete] = useState(false);
  const { data } = useCategories();
  const pix = hintResolver(
    (data?.list ?? []).map(category => ({
      id: category.id,
      name: category.name,
      isIncome: Boolean(category.is_income),
      isHidden: Boolean(category.hidden),
    })),
  )('pixOut');

  const people = new Map<string, Person>();
  for (const entry of ledger.entries) {
    if (
      pix === null ||
      entry.category !== pix ||
      entry.amount >= 0 ||
      !entry.payeeName
    ) {
      continue;
    }
    const { key } = readMerchant(entry.payeeName);
    const person = people.get(key) ?? {
      key,
      name: entry.payeeName,
      total: 0,
      entries: [],
    };
    person.total -= entry.amount;
    person.entries.push(entry);
    people.set(key, person);
  }
  const listed = [...people.values()]
    .filter(
      ({ total, entries }) => total >= MIN_TOTAL && entries.length >= MIN_TIMES,
    )
    .sort((a, b) => b.total - a.total);
  if (listed.length === 0) {
    return null;
  }

  async function answer(person: Person, category: string) {
    await send('autopilot-answer', {
      key: person.key,
      isPlace: true,
      category,
      transactionIds: person.entries.map(({ id }) => id),
    });
    onAnswered();
  }

  const shown = isComplete ? listed : listed.slice(0, SHOWN);
  return (
    <Card title={t('Pix que se repetem')}>
      <CardNote style={{ paddingBottom: 12 }}>
        <Trans>
          Se quiser, diga o que são: eu passo a separar esses gastos do resto
          dos Pix.
        </Trans>
      </CardNote>
      {shown.map(person => (
        <ListRow
          key={person.key}
          leading={<IconTile Icon={SvgUser} hue="var(--dfl-hue-cyan)" />}
          title={person.name}
          subtitle={t('{{times}} vezes', { times: person.entries.length })}
          value={
            <Amount
              value={person.total}
              style={{ fontSize: 15, fontWeight: 600 }}
            />
          }
          aria-label={t('Dizer o que são os Pix para {{name}}', {
            name: person.name,
          })}
          onPress={() =>
            pickCategory(person.name, category => void answer(person, category))
          }
        />
      ))}
      {shown.length < listed.length && (
        <ListRow
          title={t('Ver os outros {{others}}', {
            others: listed.length - shown.length,
          })}
          onPress={() => setIsComplete(true)}
        />
      )}
    </Card>
  );
}
