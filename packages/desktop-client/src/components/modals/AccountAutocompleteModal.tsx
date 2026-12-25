import React from 'react';
import { useTranslation } from 'react-i18next';

import { AccountAutocomplete } from '#components/autocomplete/AccountAutocomplete';
import type { Modal as ModalType } from '#modals/modalsSlice';

import { PickerModal } from './PickerModal';

type AccountAutocompleteModalProps = Extract<
  ModalType,
  { name: 'account-autocomplete' }
>['options'];

export function AccountAutocompleteModal({
  onSelect,
  includeClosedAccounts,
  hiddenAccounts,
  onClose,
}: AccountAutocompleteModalProps) {
  const { t } = useTranslation();

  return (
    <PickerModal
      name="account-autocomplete"
      title={t('Account')}
      onClose={onClose}
    >
      {({ close, listProps }) => (
        <AccountAutocomplete
          focused
          embedded
          closeOnBlur={false}
          onClose={close}
          {...listProps}
          onSelect={onSelect}
          includeClosedAccounts={includeClosedAccounts}
          hiddenAccounts={hiddenAccounts}
          value={null}
        />
      )}
    </PickerModal>
  );
}
