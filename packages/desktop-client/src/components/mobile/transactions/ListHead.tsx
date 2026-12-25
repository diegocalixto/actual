import React, { useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { HeadSearch } from '#components/kit/HeadSearch';
import {
  HeadChip,
  HeadFigure,
  IconButton,
  PlaceHead,
} from '#components/kit/PlaceHead';
import { CellValue } from '#components/spreadsheet/CellValue';
import { usePlace } from '#hooks/usePlace';
import { useSheetValue } from '#hooks/useSheetValue';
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

type ListHeadProps = {
  /** What the lines add up to. Without one, the search is what is on top. */
  balance?: BalanceBinding;
  /** What a person ticked off by hand, and what is left to tick. */
  cleared?: { cleared: ClearedBinding; uncleared: UnclearedBinding };
  /** While reconciling, the two are the point and never step aside. */
  alwaysShowCleared?: boolean;
  /** Spending, a card's bill: what it holds is money out, and reads as such. */
  isOwed?: boolean;
  /** Under the figure: a bill due, the bank's agreement, something to answer. */
  chips?: ReactNode;
  searchLabel: string;
  onSearch: (searchText: string) => void;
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

/** The top of a list of transactions, in the colour of its place. */
export function ListHead({
  balance,
  cleared,
  alwaysShowCleared = false,
  isOwed = false,
  chips,
  searchLabel,
  onSearch,
}: ListHeadProps) {
  const { t } = useTranslation();
  const place = usePlace() ?? 'entries';
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <PlaceHead place={place} title={searchLabel}>
      {balance && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            data-testid="transactions-balance"
            style={{ flex: 1, minWidth: 0, containerType: 'inline-size' }}
          >
            <BalanceCell binding={balance}>
              {({ value }) => (
                <HeadFigure
                  value={
                    value !== null && isOwed && value <= 0
                      ? Math.abs(value)
                      : value
                  }
                />
              )}
            </BalanceCell>
          </View>
          <IconButton
            icon={isSearchOpen ? 'close' : 'search'}
            label={isSearchOpen ? t('Fechar a busca') : t('Buscar')}
            onPress={() => {
              if (isSearchOpen) {
                onSearch('');
              }
              setIsSearchOpen(!isSearchOpen);
            }}
          />
        </View>
      )}
      {(!balance || isSearchOpen) && (
        <HeadSearch
          label={searchLabel}
          hasFocus={isSearchOpen}
          onSearch={onSearch}
        />
      )}
      {chips && (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 8,
            '&:empty': { display: 'none' },
          }}
        >
          {chips}
        </View>
      )}
      {cleared && <Cleared {...cleared} isAlwaysShown={alwaysShowCleared} />}
    </PlaceHead>
  );
}

function Cleared({
  cleared,
  uncleared,
  isAlwaysShown,
}: NonNullable<ListHeadProps['cleared']> & { isAlwaysShown: boolean }) {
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
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <HeadChip icon="check">
        <Trans>Cleared</Trans>{' '}
        <span data-testid="transactions-balance-cleared">
          <Amount value={clearedAmount ?? 0} style={{ color: 'inherit' }} />
        </span>
      </HeadChip>
      <HeadChip>
        <Trans>Uncleared</Trans>{' '}
        <span data-testid="transactions-balance-uncleared">
          <Amount value={unclearedAmount ?? 0} style={{ color: 'inherit' }} />
        </span>
      </HeadChip>
    </View>
  );
}
