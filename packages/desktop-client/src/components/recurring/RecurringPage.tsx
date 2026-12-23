import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { SvgCreditCard } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { Card, CardBody, CardNote } from '#components/kit/Card';
import { CategoryTile, IconTile } from '#components/kit/IconTile';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { ListRow } from '#components/kit/ListRow';
import { Meter } from '#components/kit/Meter';
import { Pill } from '#components/kit/Pill';
import { EntryRows } from '#components/spending/SpendingList';
import { useAccounts } from '#hooks/useAccounts';
import { usePrivacyMode } from '#hooks/usePrivacyMode';
import {
  formatDay,
  formatMoney,
  formatMonth,
  formatNearDay,
} from '#insights/format';
import { findCommitments } from '#insights/recurring';
import type { InstallmentPlan, RecurringCharge } from '#insights/recurring';
import { useAutopilot, useLedger } from '#insights/useInsights';

import { ChargeNameField } from './ChargeNameField';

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
      subtitle={t('O que é cobrado todo mês, achado nos seus lançamentos')}
    >
      {!isLoading && (
        <KitColumns
          left={
            <>
              <Card>
                <CardBody style={{ padding: 16, gap: 4 }}>
                  <Text style={{ fontSize: 13.5, color: 'var(--dfl-text-2)' }}>
                    <Trans>Todo mês</Trans>
                  </Text>
                  <Amount
                    value={monthlyTotal}
                    style={{
                      fontSize: 32,
                      fontWeight: 700,
                      letterSpacing: -0.9,
                      lineHeight: 1.15,
                    }}
                  />
                  <Text style={{ fontSize: 13.5, color: 'var(--dfl-text-2)' }}>
                    <Amount value={monthlyTotal * 12} isShort tone="soft" />{' '}
                    <Trans>por ano</Trans>
                  </Text>
                </CardBody>
                {toCome > 0 && (
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '12px 16px 13px',
                      borderTop: '1px solid var(--dfl-line)',
                      fontSize: 14,
                    }}
                  >
                    <Text style={{ color: 'var(--dfl-text-2)' }}>
                      {t('Ainda vem em {{month}}', {
                        month: formatMonth(month),
                      })}
                    </Text>
                    <Amount value={toCome} style={{ fontWeight: 650 }} />
                  </View>
                )}
              </Card>
              <Card title={t('Ativas')}>
                {current.length === 0 && (
                  <CardNote>
                    <Trans>
                      Nenhuma cobrança repetida ainda. Elas aparecem sozinhas a
                      partir do segundo mês.
                    </Trans>
                  </CardNote>
                )}
                {current.map(row)}
              </Card>
            </>
          }
          right={
            <>
              {installments.length > 0 && (
                <Card title={t('Parcelas em andamento')}>
                  {installments.map(plan => (
                    <InstallmentRow
                      key={plan.id}
                      plan={plan}
                      accountName={accountName(plan.account)}
                    />
                  ))}
                </Card>
              )}
              {stopped.length > 0 && (
                <Card title={t('Pararam de vir')}>
                  <CardNote style={{ paddingBottom: 12 }}>
                    <Trans>
                      Não foram cobradas quando deviam. Não entram no total.
                    </Trans>
                  </CardNote>
                  {stopped.map(row)}
                </Card>
              )}
            </>
          }
        />
      )}
    </KitPage>
  );
}

function ChargeRow({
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
  const next = formatNearDay(charge.nextDate, today, {
    today: t('hoje'),
    yesterday: t('ontem'),
    tomorrow: t('amanhã'),
  });
  // Behind today and not late: the banks were not read since.
  const ahead =
    charge.nextDate < today
      ? t('Esperada {{day}}', { day: next })
      : t('Próxima {{day}}', { day: next });
  const line = {
    active: ahead,
    new: ahead,
    due: t('Esperada {{day}}, ainda não apareceu', { day: next }),
    stopped: t('Última em {{day}}', { day: formatDay(charge.lastDate) }),
  }[charge.status];
  // What a charge that stopped used to cost is of no use to anyone.
  const previousAmount =
    charge.status === 'stopped' ? null : charge.previousAmount;
  const hasRisen = previousAmount !== null && charge.amount > previousAmount;

  return (
    <View style={{ flexShrink: 0 }}>
      <ListRow
        leading={<CategoryTile id={charge.category} name={categoryName} />}
        title={charge.name ?? t('Sem nome')}
        subtitle={[
          charge.billedBy,
          line,
          // Which card it is on matters when it is on two of them.
          charge.isDoubled ? accountName(charge.account) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        value={
          <Amount
            value={charge.amount}
            tone={charge.status === 'stopped' ? 'soft' : 'plain'}
            style={{ fontSize: 15, fontWeight: 600 }}
          />
        }
        footer={
          (previousAmount !== null ||
            charge.isDoubled ||
            charge.status === 'new') && (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 6,
                paddingLeft: 50,
              }}
            >
              {previousAmount !== null && (
                <Pill tone={hasRisen ? 'warn' : 'good'}>
                  {isPrivate
                    ? hasRisen
                      ? t('Subiu')
                      : t('Baixou')
                    : hasRisen
                      ? t('Subiu, era {{amount}}', {
                          amount: formatMoney(previousAmount),
                        })
                      : t('Baixou, era {{amount}}', {
                          amount: formatMoney(previousAmount),
                        })}
                </Pill>
              )}
              {charge.isDoubled && (
                <Pill tone="warn">
                  <Trans>Cobrada em dois cartões</Trans>
                </Pill>
              )}
              {charge.status === 'new' && (
                <Pill tone="accent">
                  <Trans>Começou agora</Trans>
                </Pill>
              )}
            </View>
          )
        }
        isExpanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
      />
      {isOpen && (
        <>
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

function InstallmentRow({
  plan,
  accountName,
}: {
  plan: InstallmentPlan;
  accountName: string;
}) {
  const { t } = useTranslation();
  return (
    <ListRow
      leading={<IconTile Icon={SvgCreditCard} hue="var(--dfl-hue-blue)" />}
      title={plan.name ?? t('Sem nome')}
      subtitle={`${t('{{paid}} de {{total}} pagas', plan)} · ${accountName}`}
      value={
        <Amount value={plan.amount} style={{ fontSize: 15, fontWeight: 600 }} />
      }
      note={
        <>
          <Trans>faltam</Trans> <Amount value={plan.remaining} tone="soft" />
        </>
      }
      footer={
        <View style={{ paddingLeft: 50 }}>
          <Meter
            share={plan.paid / plan.total}
            color="var(--dfl-hue-blue)"
            height={5}
          />
        </View>
      }
    />
  );
}
