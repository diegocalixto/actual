import React from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { FinancialText } from '#components/FinancialText';
import { PrivacyFilter } from '#components/PrivacyFilter';
import { CellValue } from '#components/spreadsheet/CellValue';
import { useSheetValue } from '#hooks/useSheetValue';
import { formatMoney } from '#insights/format';
import type { Binding, SheetFields, SheetNames } from '#spreadsheet';

export type BalanceBinding =
  | Binding<'account', 'onbudget-accounts-balance'>
  | Binding<'account', 'offbudget-accounts-balance'>
  | Binding<'account', 'closed-accounts-balance'>
  | Binding<SheetNames, 'uncategorized-balance'>
  | Binding<'category', 'balance'>
  | Binding<'account', 'balance'>
  | Binding<'account', 'accounts-balance'>;

export type ClearedBinding =
  | Binding<'category', 'balanceCleared'>
  | Binding<'account', 'balanceCleared'>;

export type UnclearedBinding =
  | Binding<'category', 'balanceUncleared'>
  | Binding<'account', 'balanceUncleared'>;

type ListBalanceProps = {
  balance: BalanceBinding;
  /** What a person ticked off by hand, and what is left to tick. */
  cleared?: { cleared: ClearedBinding; uncleared: UnclearedBinding };
  /** While reconciling, the two are the point and never step aside. */
  alwaysShowCleared?: boolean;
  /** A credit card: what it holds is what there is to pay. */
  isCard?: boolean;
  /** Under the figure: the bank agrees, a bill is due. */
  caption?: ReactNode;
};

/** The sheet follows from the field, so any of the bindings above fits. */
function BalanceCell<
  FieldName extends SheetFields<'account'> | SheetFields<'category'>,
>(
  props: ComponentProps<
    typeof CellValue<
      FieldName extends SheetFields<'account'> ? 'account' : 'category',
      FieldName
    >
  >,
) {
  return <CellValue {...props} />;
}

/** What a register adds up to, above its lines. */
export function ListBalance({
  balance,
  cleared,
  alwaysShowCleared = false,
  isCard = false,
  caption,
}: ListBalanceProps) {
  return (
    <View
      style={{ alignItems: 'center', gap: 3, padding: '16px 16px 6px 16px' }}
    >
      <BalanceCell binding={balance}>
        {({ value }) => <BalanceFigure amount={value} isCard={isCard} />}
      </BalanceCell>
      {caption && (
        <Text
          style={{
            maxWidth: 330,
            fontSize: 12.5,
            textAlign: 'center',
            color: theme.pageTextLight,
          }}
        >
          {caption}
        </Text>
      )}
      {cleared && <Cleared {...cleared} isAlwaysShown={alwaysShowCleared} />}
    </View>
  );
}

function BalanceFigure({
  amount,
  isCard,
}: {
  /** `null` until it is known: a dash then, since zero would be an answer. */
  amount: number | null;
  isCard: boolean;
}) {
  const { t } = useTranslation();
  const isOwed = isCard && (amount ?? 0) <= 0;
  return (
    <>
      <Text style={{ fontSize: 13, color: theme.pageTextLight }}>
        {isOwed ? t('A pagar') : isCard ? t('A seu favor') : t('Balance')}
      </Text>
      <FinancialText
        style={{
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: -0.6,
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
          color:
            (amount ?? 0) < 0 && !isCard
              ? theme.numberNegative
              : theme.pageText,
        }}
        data-testid="transactions-balance"
      >
        <PrivacyFilter>
          {amount === null
            ? '—'
            : formatMoney(isOwed ? Math.abs(amount) : amount)}
        </PrivacyFilter>
      </FinancialText>
    </>
  );
}

function Cleared({
  cleared,
  uncleared,
  isAlwaysShown,
}: NonNullable<ListBalanceProps['cleared']> & { isAlwaysShown: boolean }) {
  const { t } = useTranslation();
  const clearedAmount = useSheetValue<'account' | 'category', 'balanceCleared'>(
    cleared,
  );
  const unclearedAmount = useSheetValue<
    'account' | 'category',
    'balanceUncleared'
  >(uncleared);

  if (!unclearedAmount && !isAlwaysShown) {
    return null;
  }

  return (
    <View style={{ flexDirection: 'row', gap: 16, marginTop: 3 }}>
      <ClearedPart
        label={t('Cleared')}
        amount={clearedAmount ?? 0}
        testId="transactions-balance-cleared"
      />
      <ClearedPart
        label={t('Uncleared')}
        amount={unclearedAmount ?? 0}
        testId="transactions-balance-uncleared"
      />
    </View>
  );
}

function ClearedPart({
  label,
  amount,
  testId,
}: {
  label: string;
  amount: number;
  testId: string;
}) {
  return (
    <Text style={{ fontSize: 12.5, color: theme.pageTextLight }}>
      {label}{' '}
      <FinancialText
        style={{ fontWeight: 600, color: theme.pageText }}
        data-testid={testId}
      >
        <PrivacyFilter>{formatMoney(amount)}</PrivacyFilter>
      </FinancialText>
    </Text>
  );
}
