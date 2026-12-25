import React from 'react';
import { GridList, ListLayout, Virtualizer } from 'react-aria-components';
import { Trans, useTranslation } from 'react-i18next';

import type { PayeeEntity } from '@actual-app/core/types/models';

import { PAGE_FOOT } from '#components/appshell/shellTheme';
import { EmptyList } from '#components/tools/ToolList';
import { usePayeeLook } from '#hooks/usePayeeLook';

import { PayeesListItem } from './PayeesListItem';

type PayeesListProps = {
  payees: PayeeEntity[];
  ruleCounts: Map<string, number>;
  isLoading?: boolean;
  onPayeePress: (payee: PayeeEntity) => void;
  onPayeeDelete: (payee: PayeeEntity) => void;
  onPayeeRuleAction: (payee: PayeeEntity) => void;
};

export function PayeesList({
  payees,
  ruleCounts,
  isLoading = false,
  onPayeePress,
  onPayeeDelete,
  onPayeeRuleAction,
}: PayeesListProps) {
  const { t } = useTranslation();
  const lookFor = usePayeeLook();

  if (payees.length === 0) {
    return (
      <EmptyList isLoading={isLoading}>
        <Trans>No payees found.</Trans>
      </EmptyList>
    );
  }

  return (
    <Virtualizer layout={ListLayout} layoutOptions={{ rowHeight: 68 }}>
      <GridList
        aria-label={t('Payees')}
        aria-busy={isLoading || undefined}
        items={payees}
        style={{
          flex: 1,
          padding: `10px 0 ${PAGE_FOOT}`,
          overflow: 'auto',
        }}
        dependencies={[ruleCounts, lookFor]}
      >
        {payee => (
          <PayeesListItem
            value={payee}
            look={lookFor(payee)}
            ruleCount={ruleCounts.get(payee.id) ?? 0}
            onAction={() => onPayeePress(payee)}
            onDelete={() => onPayeeDelete(payee)}
            onViewRules={() => onPayeeRuleAction(payee)}
          />
        )}
      </GridList>
    </Virtualizer>
  );
}
