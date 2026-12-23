import React, { useState } from 'react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import type {
  AutopilotLogItem,
  AutopilotRun,
  AutopilotStatus,
} from '@actual-app/core/shared/autopilot/journal';

import { Amount } from '#components/kit/Amount';
import { Card, CardNote } from '#components/kit/Card';
import { KitButton } from '#components/kit/KitButton';
import { ListRow } from '#components/kit/ListRow';
import { useAccounts } from '#hooks/useAccounts';
import {
  dayOfInstant,
  formatDay,
  formatNearDay,
  formatTime,
  sentence,
} from '#insights/format';
import type { Ledger } from '#insights/useInsights';

const RUNS_SHOWN = 6;
const ITEMS_SHOWN = 12;

type AutopilotLogProps = {
  status: AutopilotStatus;
  ledger: Ledger;
  onUndone: () => void;
  footer: ReactNode;
};

/** What the autopilot did, run by run, and the way to take any of it back. */
export function AutopilotLog({
  status,
  ledger,
  onUndone,
  footer,
}: AutopilotLogProps) {
  const { t } = useTranslation();
  return (
    <Card title={t('O que eu fiz')}>
      <CardNote style={{ paddingBottom: 12 }}>
        {status.runs.length === 0 ? (
          <Trans>
            Depois de cada leitura dos bancos eu ligo as transferências entre as
            suas contas, tiro o que veio repetido, arrumo os nomes e classifico
            os gastos.
          </Trans>
        ) : (
          <Trans>Toque numa leitura para ver ou desfazer.</Trans>
        )}
      </CardNote>
      {status.runs.slice(0, RUNS_SHOWN).map(run => (
        <RunRow key={run.at} run={run} ledger={ledger} onUndone={onUndone} />
      ))}
      <View
        style={{
          padding: '12px 16px 14px',
          borderTop: '1px solid var(--dfl-line)',
        }}
      >
        {footer}
      </View>
    </Card>
  );
}

function useSummary() {
  const { t } = useTranslation();
  return ({ items }: AutopilotRun): string => {
    const count = (type: AutopilotLogItem['type']) =>
      items.filter(item => item.type === type).length;
    const names = items.find(item => item.type === 'payees');
    const parts = [
      [count('categorize'), t('classifiquei 1'), 'classifiquei {{n}}'],
      [
        count('link'),
        t('liguei 1 transferência'),
        'liguei {{n}} transferências',
      ],
      [
        count('expect'),
        t('anotei 1 pagamento a caminho'),
        'anotei {{n}} pagamentos a caminho',
      ],
      [
        count('removeDuplicate'),
        t('tirei 1 repetido'),
        'tirei {{n}} repetidos',
      ],
      [count('adjustOpening'), t('acertei 1 saldo'), 'acertei {{n}} saldos'],
      [
        count('retireReminder'),
        t('arquivei 1 lembrete'),
        'arquivei {{n}} lembretes',
      ],
      [names?.count ?? 0, t('arrumei 1 nome'), 'arrumei {{n}} nomes'],
    ] as const;
    return sentence(
      parts
        .filter(([n]) => n > 0)
        .map(([n, one, many]) =>
          n === 1 ? one : many.replace('{{n}}', `${n}`),
        )
        .join(', '),
    );
  };
}

function RunRow({
  run,
  ledger,
  onUndone,
}: {
  run: AutopilotRun;
  ledger: Ledger;
  onUndone: () => void;
}) {
  const { t } = useTranslation();
  const summarize = useSummary();
  const [isOpen, setIsOpen] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const instant = Date.parse(run.at);
  const items = run.items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.type !== 'payees');
  const shown = isComplete ? items : items.slice(0, ITEMS_SHOWN);

  return (
    <View style={{ flexShrink: 0 }}>
      <ListRow
        title={`${sentence(
          formatNearDay(dayOfInstant(instant), ledger.today, {
            today: t('hoje'),
            yesterday: t('ontem'),
            tomorrow: t('amanhã'),
          }),
        )}, ${formatTime(instant)}`}
        subtitle={summarize(run)}
        isExpanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
      />
      {isOpen && (
        <View
          style={{ flexShrink: 0, backgroundColor: 'rgba(3, 6, 11, 0.45)' }}
        >
          {shown.map(({ item, index }) => (
            <ItemRow
              key={index}
              item={item}
              ledger={ledger}
              onUndo={async () => {
                await send('autopilot-undo', { at: run.at, index });
                onUndone();
              }}
            />
          ))}
          {shown.length < items.length && (
            <ListRow
              isNested
              title={t('Ver os outros {{others}}', {
                others: items.length - shown.length,
              })}
              onPress={() => setIsComplete(true)}
            />
          )}
        </View>
      )}
    </View>
  );
}

function ItemRow({
  item,
  ledger,
  onUndo,
}: {
  item: AutopilotLogItem;
  ledger: Ledger;
  onUndo: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [isBusy, setIsBusy] = useState(false);
  const { data: accounts = [] } = useAccounts();
  if (item.type === 'payees') {
    return null;
  }
  const account = (id: string) =>
    accounts.find(candidate => candidate.id === id)?.name ?? t('outra conta');

  let title: string;
  let detail: string;
  let amount: number | null;
  switch (item.type) {
    case 'link':
      title = item.isCardPayment
        ? t('Pagamento de fatura')
        : t('Transferência entre suas contas');
      detail = t('{{day}}, de {{from}} para {{to}}', {
        day: formatDay(item.date),
        from: account(item.from),
        to: account(item.to),
      });
      amount = item.amount;
      break;
    case 'expect':
      title = t('Pagamento a caminho');
      detail = t('{{day}}, para {{to}}', {
        day: formatDay(item.date),
        to: account(item.account),
      });
      amount = item.amount;
      break;
    case 'removeDuplicate':
      title = item.name || t('Lançamento repetido');
      detail = item.isWithdrawn
        ? t('{{day}}, o banco cancelou', { day: formatDay(item.date) })
        : t('{{day}}, veio duas vezes do banco', { day: formatDay(item.date) });
      ({ amount } = item);
      break;
    case 'retireReminder':
      title = item.name ?? t('Lembrete');
      detail = t('Lembrete de {{day}}, a cobrança não veio', {
        day: formatDay(item.date),
      });
      amount = null;
      break;
    case 'adjustOpening':
      title = t('Saldo inicial acertado');
      detail = account(item.account);
      ({ amount } = item);
      break;
    default: {
      const entry = ledger.entries.find(({ id }) => id === item.id);
      title = entry?.payeeName ?? t('Lançamento');
      detail = [
        entry ? formatDay(entry.date) : null,
        ledger.categories.nameOf(item.category),
      ]
        .filter(Boolean)
        .join(' · ');
      amount = entry?.amount ?? null;
    }
  }

  return (
    <View
      style={{
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: '9px 12px 9px 30px',
        borderTop: '1px solid var(--dfl-line)',
        opacity: item.undone ? 0.5 : 1,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text
          style={{
            fontSize: 14,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </Text>
        <Text style={{ fontSize: 12.5, color: 'var(--dfl-text-2)' }}>
          {detail}
        </Text>
      </View>
      {amount !== null && (
        <Amount
          value={Math.abs(amount)}
          tone="soft"
          style={{ fontSize: 13.5 }}
        />
      )}
      {item.undone ? (
        <Text style={{ fontSize: 12.5, color: 'var(--dfl-text-3)' }}>
          <Trans>Desfeito</Trans>
        </Text>
      ) : (
        <KitButton
          look="link"
          size="small"
          isDisabled={isBusy}
          onPress={() => {
            setIsBusy(true);
            void onUndo().finally(() => setIsBusy(false));
          }}
        >
          <Trans>Desfazer</Trans>
        </KitButton>
      )}
    </View>
  );
}
