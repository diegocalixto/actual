import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { FinancialText } from '#components/FinancialText';
import { Amount } from '#components/kit/Amount';
import { PrivacyFilter } from '#components/PrivacyFilter';
import {
  currencySymbol,
  fittedFontSize,
  formatDigits,
} from '#components/v2lab/LabStyle';
import { formatDay, formatWeekday } from '#insights/format';
import type { Payday } from '#insights/payday';
import type { Wallet } from '#insights/useInsights';

import { FreshnessLine } from './FreshnessLine';

type TodayHeroProps = {
  wallet: Wallet;
  payday: Payday | null;
  /** What should still be charged before that salary, positive. */
  expected: number;
};

/**
 * How much there is, once what is already owed on the cards is paid.
 *
 * One figure and the subtraction that makes it, then what it means until the
 * next salary: what is left a day once the charges on their way are set aside,
 * or that they come to more than there is.
 */
export function TodayHero({ wallet, payday, expected }: TodayHeroProps) {
  const { total, inAccounts, owed, freshness } = wallet;
  const isShort = total !== null && total < 0;
  // Below zero there is nothing to spread over the days that are left.
  const hasForecast = payday !== null && total !== null && total > 0;
  const digits = total === null ? '—' : formatDigits(Math.abs(total));
  const color = isShort ? 'var(--dfl-negative)' : '#ffffff';

  return (
    <View
      style={{
        flexShrink: 0,
        overflow: 'hidden',
        borderRadius: 22,
        border: '1px solid var(--dfl-hero-line)',
        backgroundImage:
          'radial-gradient(120% 140% at 100% 0%, #1c3a66 0%, rgba(20, 40, 74, 0.55) 34%, transparent 66%), linear-gradient(140deg, #0c1526 0%, #0a1322 100%)',
      }}
    >
      <View
        style={{
          padding: '20px 20px 16px',
          gap: 8,
          containerType: 'inline-size',
        }}
      >
        <Text style={{ fontSize: 13.5, fontWeight: 550, color: '#b9c6d9' }}>
          <Trans>Seu dinheiro, já sem os cartões</Trans>
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          {total !== null && (
            <Text style={{ fontSize: 21, fontWeight: 600, color }}>
              {isShort ? `−${currencySymbol()}` : currencySymbol()}
            </Text>
          )}
          <FinancialText
            style={{
              fontSize: fittedFontSize({
                designSize: '42px',
                room: '100cqi - 52px',
                floor: '22px',
                letterSpacing: -1.4,
                figures: [digits],
              }),
              fontWeight: 720,
              letterSpacing: -1.4,
              lineHeight: 1.05,
              whiteSpace: 'nowrap',
              color,
            }}
          >
            {total === null ? digits : <PrivacyFilter>{digits}</PrivacyFilter>}
          </FinancialText>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            gap: '4px 7px',
            fontSize: 13.5,
            color: '#b9c6d9',
          }}
        >
          <Amount value={inAccounts} style={{ fontWeight: 600 }} />
          <Text>
            <Trans>nas contas</Trans>
          </Text>
          {owed !== null && owed !== 0 && (
            <>
              <Text>{owed > 0 ? '−' : '+'}</Text>
              <Amount value={Math.abs(owed)} style={{ fontWeight: 600 }} />
              <Text>
                <Trans>nos cartões</Trans>
              </Text>
            </>
          )}
        </View>
      </View>

      {(hasForecast || freshness.linked.length > 0) && (
        <View
          style={{
            gap: 5,
            padding: '12px 20px 14px',
            borderTop: '1px solid rgba(122, 168, 224, 0.14)',
            backgroundColor: 'rgba(5, 9, 17, 0.38)',
          }}
        >
          {hasForecast && (
            <UntilPayday total={total} expected={expected} payday={payday} />
          )}
          <FreshnessLine freshness={freshness} />
        </View>
      )}
    </View>
  );
}

function UntilPayday({
  total,
  expected,
  payday,
}: {
  total: number;
  expected: number;
  payday: Payday;
}) {
  const { t } = useTranslation();
  const day = {
    weekday: formatWeekday(payday.date),
    day: formatDay(payday.date),
  };
  const free = total - expected;

  if (free <= 0) {
    return (
      <Text style={{ fontSize: 14, lineHeight: 1.45 }}>
        {payday.isLate
          ? t('O salário ainda não apareceu, e devem vir')
          : t('Até o salário, {{weekday}}, {{day}}, ainda devem vir', day)}{' '}
        <Amount
          value={expected}
          isShort
          tone="warn"
          style={{ fontWeight: 700 }}
        />{' '}
        <Trans>em cobranças, mais do que você tem</Trans>
      </Text>
    );
  }
  return (
    <>
      <Text style={{ fontSize: 14, lineHeight: 1.45 }}>
        <Amount
          value={Math.floor(free / Math.max(1, payday.daysLeft))}
          isShort
          style={{ fontWeight: 700 }}
        />{' '}
        {payday.isLate
          ? t('livres; o salário ainda não apareceu')
          : payday.daysLeft === 0
            ? t('livres; o salário cai hoje')
            : payday.daysLeft === 1
              ? t('livres para hoje; o salário cai amanhã')
              : t('livres por dia até o salário, {{weekday}}, {{day}}', day)}
      </Text>
      {expected > 0 && (
        <Text style={{ fontSize: 12.5, color: '#93a1b6' }}>
          <Trans>Já guardando</Trans>{' '}
          <Amount value={expected} isShort tone="soft" />{' '}
          <Trans>para as cobranças que faltam</Trans>
        </Text>
      )}
    </>
  );
}
