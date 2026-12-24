import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { send } from '@actual-app/core/platform/client/connection';
import { getNormalisedString } from '@actual-app/core/shared/normalisation';
import type { PayeeEntity } from '@actual-app/core/types/models';

import { ToolPage } from '#components/tools/ToolPage';
import { useNavigate } from '#hooks/useNavigate';
import { usePayeeRuleCounts } from '#hooks/usePayeeRuleCounts';
import { usePayees } from '#hooks/usePayees';
import { useUndo } from '#hooks/useUndo';
import { addNotification } from '#notifications/notificationsSlice';
import { useDispatch } from '#redux';

import { PayeesList } from './PayeesList';
import { useOpenPayeeRules } from './useOpenPayeeRules';

export function MobilePayeesPage() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { data: payees = [], isPending } = usePayees();
  const { showUndoNotification } = useUndo();
  const [filter, setFilter] = useState('');
  const { data: ruleCounts = new Map() } = usePayeeRuleCounts();

  // The other side of a transfer is an account, and is looked after as one.
  const wanted = getNormalisedString(filter);
  const filteredPayees = payees.filter(
    ({ name, transfer_acct: account }) =>
      !account && getNormalisedString(name).includes(wanted),
  );

  const handlePayeePress = useCallback(
    (payee: PayeeEntity) => {
      void navigate(`/payees/${payee.id}`);
    },
    [navigate],
  );

  const openPayeeRules = useOpenPayeeRules();

  const handlePayeeDelete = useCallback(
    async (payee: PayeeEntity) => {
      try {
        await send('payees-batch-change', { deleted: [{ id: payee.id }] });
        showUndoNotification({
          message: t('Payee "{{name}}" deleted successfully', {
            name: payee.name,
          }),
        });
      } catch (error) {
        console.error('Failed to delete payee:', error);
        dispatch(
          addNotification({
            notification: {
              type: 'error',
              message: t('Failed to delete payee. Please try again.'),
            },
          }),
        );
      }
    },
    [dispatch, showUndoNotification, t],
  );

  return (
    <ToolPage
      title={t('Payees')}
      search={{
        label: t('Filter payees…'),
        value: filter,
        onSearch: setFilter,
      }}
    >
      <PayeesList
        payees={filteredPayees}
        ruleCounts={ruleCounts}
        isLoading={isPending}
        onPayeePress={handlePayeePress}
        onPayeeDelete={handlePayeeDelete}
        onPayeeRuleAction={payee => void openPayeeRules(payee)}
      />
    </ToolPage>
  );
}
