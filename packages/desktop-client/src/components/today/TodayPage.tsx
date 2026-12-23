import React from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';

import { KitColumns, KitPage } from '#components/kit/KitPage';
import { useAccounts } from '#hooks/useAccounts';
import { useNavigate } from '#hooks/useNavigate';
import { useSyncServerStatus } from '#hooks/useSyncServerStatus';
import { recentNotices } from '#insights/notices';
import type { Notice } from '#insights/notices';
import { nextPayday } from '#insights/payday';
import { findCommitments, upcomingCharges } from '#insights/recurring';
import { spendingOfMonth, usualSpending } from '#insights/spending';
import { useAutopilot, useLedger, useWallet } from '#insights/useInsights';
import type { Ledger, Wallet } from '#insights/useInsights';

import { AutopilotStrip } from './AutopilotStrip';
import type { Alert } from './AutopilotStrip';
import { TodayHero } from './TodayHero';
import { TodayMonth } from './TodayMonth';
import { TodayRecent } from './TodayRecent';
import { TodayUpcoming } from './TodayUpcoming';

/** Signature of this fork. A person's name, so it is never translated. */
const SIGNATURE = 'Diego Calixto';

/**
 * No script face is bundled, so the signature leans on the ones the system
 * already installs: macOS, Windows, then Linux, then whatever `cursive` is.
 */
const SIGNATURE_FONTS =
  "'Snell Roundhand', 'Apple Chancery', 'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', 'URW Chancery L', 'Z003', cursive";

/** How far ahead "next" reaches. */
const DAYS_AHEAD = 16;
/** A bill this close is worth a line at the top. */
const DAYS_TO_WARN = 5;

function salaryCategories({
  categories,
  entries,
}: Ledger): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const { category } of entries) {
    if (
      category !== null &&
      categories.kindOf(category) === 'classifiedIncome' &&
      /sal[aá]rio|salary|paycheck/i.test(categories.nameOf(category) ?? '')
    ) {
      ids.add(category);
    }
  }
  return ids;
}

/**
 * Início: how much there is, whether anything needs the user, how the month is
 * going, what comes next and what just happened — in the order a person opens
 * a finance app to find out. The accounts, the full list of spending and the
 * history each have a screen of their own, so nothing here repeats them.
 */
export function TodayPage() {
  const { t } = useTranslation();
  const ledger = useLedger();
  const wallet = useWallet();
  const { data: accounts = [] } = useAccounts();
  const { status } = useAutopilot();

  const { entries, categories, today, known, knownUntil } = ledger;
  const month = today.slice(0, 7);
  const commitments = findCommitments(
    entries,
    categories.nameOf,
    today,
    status?.names,
    knownUntil,
  );
  const alerts = useAlerts(
    wallet,
    recentNotices(commitments.charges, entries, today),
  );
  const payday = nextPayday(entries, salaryCategories(ledger), today, known);
  const expected =
    payday === null
      ? 0
      : upcomingCharges(commitments, today, Math.max(0, payday.daysLeft - 1))
          .map(({ amount }) => amount)
          .reduce((sum, amount) => sum + amount, 0);

  return (
    <KitPage title={t('Início')} subtitle={greeting(t)}>
      <KitColumns
        left={
          <>
            <TodayHero wallet={wallet} payday={payday} expected={expected} />
            {alerts.length > 0 && <AutopilotStrip alerts={alerts} />}
            {!ledger.isLoading && (
              <TodayMonth
                spending={spendingOfMonth(entries, month, categories)}
                usual={usualSpending(entries, month, known, categories)}
                until={known < today ? known : null}
              />
            )}
          </>
        }
        right={
          !ledger.isLoading && (
            <>
              <TodayUpcoming
                upcoming={upcomingCharges(commitments, today, DAYS_AHEAD)}
                cards={wallet.cards}
                today={today}
                nameOf={categories.nameOf}
              />
              <TodayRecent
                entries={withoutFuture(ledger)}
                today={today}
                nameOf={categories.nameOf}
                accountName={id =>
                  accounts.find(account => account.id === id)?.name ?? ''
                }
              />
            </>
          )
        }
      />
      <Text
        style={{
          fontFamily: SIGNATURE_FONTS,
          fontSize: 16,
          lineHeight: 1.5,
          textAlign: 'right',
          paddingRight: 2,
          color: 'var(--dfl-text-3)',
        }}
      >
        {SIGNATURE}
      </Text>
    </KitPage>
  );
}

function greeting(t: (key: string) => string): string {
  const hour = new Date().getHours();
  if (hour < 12) {
    return t('Bom dia, Diego');
  }
  return hour < 18 ? t('Boa tarde, Diego') : t('Boa noite, Diego');
}

/** Banks list the installments to come; they are not what just happened. */
function withoutFuture({ entries, today }: Ledger) {
  return entries.filter(({ date }) => date <= today);
}

/**
 * What needs the user, worst first, and what is news. When there is neither,
 * one line says so: the silence of an app that works by itself looks the same
 * as one that stopped.
 */
function useAlerts(wallet: Wallet, notices: readonly Notice[]): Alert[] {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { status } = useAutopilot();
  const serverStatus = useSyncServerStatus();
  const { freshness } = wallet;
  if (!status || wallet.isLoading) {
    return [];
  }

  const alerts: Alert[] = [];
  for (const { account, card } of wallet.cards) {
    if (!card || card.unpaid <= 0 || card.daysLeft === null) {
      continue;
    }
    if (card.isOverdue) {
      alerts.push({
        id: `bill-${account.id}`,
        tone: 'bad',
        text: t('Fatura do {{card}} vencida', { card: account.name }),
        amount: card.unpaid,
        onPress: () => void navigate('/accounts'),
      });
    } else if (card.daysLeft <= DAYS_TO_WARN) {
      alerts.push({
        id: `bill-${account.id}`,
        tone: 'warn',
        text:
          card.daysLeft === 0
            ? t('Fatura do {{card}} vence hoje', { card: account.name })
            : card.daysLeft === 1
              ? t('Fatura do {{card}} vence amanhã', { card: account.name })
              : t('Fatura do {{card}} vence em {{days}} dias', {
                  card: account.name,
                  days: card.daysLeft,
                }),
        amount: card.unpaid,
        onPress: () => void navigate('/accounts'),
      });
    }
  }
  if (freshness.stale.length > 0 && freshness.latestSync !== null) {
    alerts.push({
      id: 'stale',
      tone: 'warn',
      // Old figures have two causes, and only one is dealt with from here.
      text:
        serverStatus === 'offline'
          ? t(
              'Sem contato com o servidor, que é quem lê os bancos. O computador está ligado, com o Docker aberto?',
            )
          : t('Os bancos não são lidos há mais de um dia. Atualizar agora?'),
      onPress: () => void navigate('/accounts'),
    });
  }

  for (const { id, kind, name, amount, category } of notices) {
    const service = name ?? t('Uma assinatura');
    alerts.push({
      id,
      tone: kind === 'started' ? 'accent' : 'warn',
      text: {
        doubled: t('{{service}}: cobrança em dois cartões', { service }),
        lateFees: t('Você pagou juros e multa'),
        raised: t('{{service}} subiu de preço', { service }),
        started: t('Assinatura nova: {{service}}', { service }),
      }[kind],
      amount,
      onPress: () =>
        void navigate(
          kind === 'lateFees'
            ? `/spending${category ? `?category=${encodeURIComponent(category)}` : ''}`
            : '/subscriptions',
        ),
    });
  }

  const { questions } = status;
  const missing = questions.filter(question => !question.isApplied).length;
  if (missing > 0) {
    alerts.push({
      id: 'review',
      tone: 'accent',
      text:
        missing === 1
          ? t('1 gasto que eu não reconheci. O que é?')
          : t('{{missing}} gastos que eu não reconheci. O que são?', {
              missing,
            }),
      onPress: () => void navigate('/review'),
    });
  }
  if (alerts.length > 0) {
    return alerts;
  }

  // Guesses are filed already and hold nothing up: they can be looked at, and
  // are never asked for.
  const guesses = questions.length;
  return [
    {
      id: 'good',
      tone: 'good',
      text:
        guesses === 0
          ? t('Tudo classificado e conferido')
          : guesses === 1
            ? t('Tudo classificado. 1 palpite para conferir, se quiser')
            : t(
                'Tudo classificado. {{guesses}} palpites para conferir, se quiser',
                {
                  guesses,
                },
              ),
      onPress: () => void navigate('/review'),
    },
  ];
}
