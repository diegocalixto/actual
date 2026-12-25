import React from 'react';
import { useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';

import { PayeeAutocomplete } from '#components/autocomplete/PayeeAutocomplete';
import { useAccounts } from '#hooks/useAccounts';
import { useNavigate } from '#hooks/useNavigate';
import { usePayees } from '#hooks/usePayees';
import type { Modal as ModalType } from '#modals/modalsSlice';

import { PickerModal } from './PickerModal';

type PayeeAutocompleteModalProps = Extract<
  ModalType,
  { name: 'payee-autocomplete' }
>['options'];

export function PayeeAutocompleteModal({
  onSelect,
  transactionAccountId,
  onClose,
}: PayeeAutocompleteModalProps) {
  const { t } = useTranslation();
  const { data: allPayees = [] } = usePayees();
  const { data: allAccounts = [] } = useAccounts();
  // Filter out the account the transaction is in as it is not a valid
  // transfer: the register does the same for its payee cell.
  const accounts = allAccounts.filter(
    account => account.id !== transactionAccountId,
  );
  const payees = allPayees.filter(
    payee =>
      !payee.transfer_acct || payee.transfer_acct !== transactionAccountId,
  );
  const navigate = useNavigate();

  const { isNarrowWidth } = useResponsive();

  return (
    <PickerModal name="payee-autocomplete" title={t('Payee')} onClose={onClose}>
      {({ close, listProps }) => (
        <PayeeAutocomplete
          payees={payees}
          accounts={accounts}
          focused
          embedded
          closeOnBlur={false}
          onClose={close}
          onManagePayees={() => navigate('/payees')}
          showManagePayees={!isNarrowWidth}
          // On a phone the picker draws the switch as a choice of two
          // above the search field; see `PayeeTransferTabs`.
          showMakeTransfer
          {...listProps}
          onSelect={onSelect}
          value={null}
        />
      )}
    </PickerModal>
  );
}
