import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';

import { Amount } from '#components/kit/Amount';
import { Card, CardNote } from '#components/kit/Card';
import { IconTile } from '#components/kit/IconTile';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { ListRow } from '#components/kit/ListRow';
import { lookForMerchant } from '#components/kit/looks';
import { HeadChip, HeadFigure } from '#components/kit/PlaceHead';
import { useAccounts } from '#hooks/useAccounts';
import { findCommitments } from '#insights/recurring';
import type { RecurringCharge } from '#insights/recurring';
import { useAutopilot, useLedger } from '#insights/useInsights';

import { ChargeRow } from './ChargeRow';

/**
 * Assinaturas: what is charged every month, found in the charges themselves.
 *
 * Nothing here is kept by hand. A new price, a service that stopped and one
 * paid twice are read off the statement, so the list is right without anyone
 * correcting it.
 */
export function RecurringPage() {
  const { t } = useTranslation();
  const { entries, categories, today, knownUntil, isLoading } = useLedger();
  const { data: accounts = [] } = useAccounts();
  const { status } = useAutopilot();
  const { charges, installments, monthlyTotal } = findCommitments(
    entries,
    categories.nameOf,
    today,
    status?.names,
    knownUntil,
  );
  const current = charges.filter(({ status }) => status !== 'stopped');
  const stopped = charges.filter(({ status }) => status === 'stopped');
  const accountName = (id: string) =>
    accounts.find(account => account.id === id)?.name ?? '';
  const month = today.slice(0, 7);
  const toCome = [...current, ...installments]
    .filter(({ nextDate }) => nextDate.slice(0, 7) <= month)
    .reduce((sum, { amount }) => sum + amount, 0);
  const row = (charge: RecurringCharge) => (
    <ChargeRow
      key={charge.id}
      charge={charge}
      categoryName={charge.category ? categories.nameOf(charge.category) : null}
      accountName={accountName}
      today={today}
    />
  );

  return (
    <KitPage
      title={t('Assinaturas')}
      place="subscriptions"
      head={
        <>
          <HeadFigure value={isLoading ? null : monthlyTotal} />
          {!isLoading && toCome > 0 && (
            <HeadChip icon="calendar">
              <Amount value={toCome} isShort style={{ color: 'inherit' }} />{' '}
              <Trans>ainda este mês</Trans>
            </HeadChip>
          )}
        </>
      }
    >
      {!isLoading && (
        <KitColumns
          left={
            <Card>
              {current.length === 0 && (
                <CardNote>
                  <Trans>
                    Elas aparecem sozinhas, a partir da segunda cobrança.
                  </Trans>
                </CardNote>
              )}
              {current.map(row)}
            </Card>
          }
          right={
            <>
              {installments.length > 0 && (
                <Card title={t('Parcelas')}>
                  {installments.map(plan => (
                    <ListRow
                      key={plan.id}
                      leading={
                        <IconTile
                          look={lookForMerchant(plan.name, {
                            id: plan.id,
                            name: 'compras',
                          })}
                        />
                      }
                      title={plan.name ?? t('Sem nome')}
                      subtitle={
                        <Text>
                          {t('{{number}} de {{total}}', {
                            number: plan.paid,
                            total: plan.total,
                          })}
                        </Text>
                      }
                      value={<Amount value={plan.amount} isBare />}
                    />
                  ))}
                </Card>
              )}
              {stopped.length > 0 && (
                <Card title={t('Pararam')}>{stopped.map(row)}</Card>
              )}
            </>
          }
        />
      )}
    </KitPage>
  );
}
