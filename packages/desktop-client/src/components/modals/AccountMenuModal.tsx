import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { PickerItem } from '#components/autocomplete/PickerItem';
import {
  Modal,
  ModalCloseButton,
  ModalHeader,
  ModalTitle,
} from '#components/common/Modal';
import { IconTile } from '#components/kit/IconTile';
import type { Look } from '#components/kit/looks';
import { Notes } from '#components/Notes';
import { validateAccountName } from '#components/util/accountValidation';
import { useAccount } from '#hooks/useAccount';
import { useAccounts } from '#hooks/useAccounts';
import { useNotes } from '#hooks/useNotes';
import { useSyncedPref } from '#hooks/useSyncedPref';
import type { Modal as ModalType } from '#modals/modalsSlice';

type AccountMenuModalProps = Extract<
  ModalType,
  { name: 'account-menu' }
>['options'];

export function AccountMenuModal({
  accountId,
  onSave,
  onCloseAccount,
  onReopenAccount,
  onEditNotes,
  onClose,
  onReconcile,
  onToggleRunningBalance,
  onToggleReconciled,
}: AccountMenuModalProps) {
  const { t } = useTranslation();
  const account = useAccount(accountId);
  const { data: accounts = [] } = useAccounts();
  const originalNotes = useNotes(`account-${accountId}`);
  const [accountNameError, setAccountNameError] = useState('');
  const [currentAccountName, setCurrentAccountName] = useState(
    account?.name || t('New Account'),
  );

  const onRename = (newName: string) => {
    newName = newName.trim();
    if (!account) {
      return;
    }
    if (!newName) {
      setCurrentAccountName(t('Account'));
    } else {
      setCurrentAccountName(newName);
    }

    if (newName !== account.name) {
      const renameAccountError = validateAccountName(
        newName,
        accountId,
        accounts,
      );
      if (renameAccountError) {
        setAccountNameError(renameAccountError);
      } else {
        setAccountNameError('');
        onSave?.({
          ...account,
          name: newName,
        });
      }
    }
  };

  const [showBalances] = useSyncedPref(`show-balances-${accountId}`);
  const [hideReconciled] = useSyncedPref(`hide-reconciled-${accountId}`);

  if (!account) {
    return null;
  }

  const actions: {
    look: Look;
    name: string;
    onPress?: () => void;
  }[] = [
    {
      look: { glyph: 'note', color: '#a87205' },
      name: t('Edit notes'),
      onPress: onEditNotes && (() => onEditNotes(account.id)),
    },
    {
      look: { glyph: 'check', color: '#23925a' },
      name: t('Reconcile'),
      onPress: onReconcile,
    },
    {
      look: { glyph: 'bars', color: '#5468a0' },
      name:
        showBalances === 'true'
          ? t('Hide running balance')
          : t('Show running balance'),
      onPress: onToggleRunningBalance,
    },
    {
      look: { glyph: 'receipt', color: '#5c6b82' },
      name:
        hideReconciled !== 'true'
          ? t('Hide reconciled transactions')
          : t('Show reconciled transactions'),
      onPress: onToggleReconciled,
    },
    account.closed
      ? {
          look: { glyph: 'wallet', color: '#2c70d8' },
          name: t('Reopen account'),
          onPress: onReopenAccount && (() => onReopenAccount(account.id)),
        }
      : {
          look: { glyph: 'trash', color: '#c93a43' },
          name: t('Close account'),
          onPress: onCloseAccount && (() => onCloseAccount(account.id)),
        },
  ];

  return (
    <Modal name="account-menu" onClose={onClose}>
      {({ state }) => (
        <>
          <ModalHeader
            title={
              <>
                <ModalTitle
                  isEditable
                  title={currentAccountName}
                  onTitleUpdate={onRename}
                />
                {accountNameError && (
                  <View style={{ color: theme.warningText }}>
                    {accountNameError}
                  </View>
                )}
              </>
            }
            rightContent={<ModalCloseButton onPress={() => state.close()} />}
          />
          {originalNotes && (
            <View style={{ flexShrink: 0, padding: '0 6px 8px' }}>
              <Notes notes={originalNotes} editable={false} focused={false} />
            </View>
          )}
          {actions.map(
            ({ look, name, onPress }) =>
              onPress && (
                <PickerItem
                  key={name}
                  tile={<IconTile look={look} size={42} />}
                  name={name}
                  embedded
                  onClick={onPress}
                />
              ),
          )}
        </>
      )}
    </Modal>
  );
}
