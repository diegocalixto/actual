import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router';

import { TextOneLine } from '@actual-app/components/text-one-line';
import * as monthUtils from '@actual-app/core/shared/months';

import { MobilePrivacyToggle } from '#components/mobile/MobilePrivacyToggle';
import { AddTransactionButton } from '#components/mobile/transactions/AddTransactionButton';
import { MobilePageHeader, Page } from '#components/Page';
import { useCategory } from '#hooks/useCategory';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { formatShortMonth } from '#insights/format';
import { indicatorSliceFromParams } from '#reports/useOpenIndicatorTransactions';

import { CategoryTransactions } from './CategoryTransactions';
import { UncategorizedTransactions } from './UncategorizedTransactions';

export function CategoryPage() {
  const { t } = useTranslation();
  const [_numberFormat] = useSyncedPref('numberFormat');
  const numberFormat = _numberFormat || 'comma-dot';
  const [hideFraction] = useSyncedPref('hideFraction');

  const { id: categoryIdParam } = useParams();
  const [searchParams] = useSearchParams();
  const month = searchParams.get('month') || monthUtils.currentMonth();
  const { data: category } = useCategory(categoryIdParam);
  // Opened from Início or Relatórios: the transactions one of their figures is
  // made of, under the indicators' rules, rather than the budget's view.
  const slice = indicatorSliceFromParams(categoryIdParam, searchParams);
  const monthLabel = formatShortMonth(month);

  return (
    <Page
      header={
        <MobilePageHeader
          title={
            <TextOneLine>
              {category
                ? `${category.name} · ${monthLabel}`
                : slice
                  ? `${
                      slice.kind === 'pendingInflows'
                        ? t('Entrou, sem categoria')
                        : t('Sem categoria')
                    } · ${monthLabel}`
                  : t('Sem categoria')}
            </TextOneLine>
          }
          rightContent={
            <>
              <AddTransactionButton categoryId={category?.id} />
              <MobilePrivacyToggle />
            </>
          }
        />
      }
      padding={0}
    >
      {/* This key forces the whole table rerender when the number format changes */}
      <Fragment key={numberFormat + hideFraction}>
        {category ? (
          <CategoryTransactions
            category={category}
            month={month}
            indicatorScope={slice?.kind === 'category'}
          />
        ) : (
          <UncategorizedTransactions
            indicatorSlice={
              slice && slice.kind !== 'category' ? { month, slice } : undefined
            }
          />
        )}
      </Fragment>
    </Page>
  );
}
