import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { tsToRelativeTime } from '@actual-app/core/shared/util';
import type { AccountEntity } from '@actual-app/core/types/models';

import { useUnlinkAccountMutation } from '#accounts';
import { BankSyncCheckboxOptions } from '#components/banksync/BankSyncCheckboxOptions';
import { FieldMapping } from '#components/banksync/FieldMapping';
import { useBankSyncAccountSettings } from '#components/banksync/useBankSyncAccountSettings';
import { FormFold, PressLine } from '#components/kit/FormLine';
import { BankTile } from '#components/kit/IconTile';
import { FIELD_LOOK } from '#components/kit/looks';
import { FormPage, FormPageNote } from '#components/mobile/FormPage';
import { useAccount } from '#hooks/useAccount';
import { useLocale } from '#hooks/useLocale';
import { useNavigate } from '#hooks/useNavigate';
import { pushModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';

export function MobileBankSyncAccountEditPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { accountId } = useParams<{ accountId: string }>();
  const account = useAccount(accountId!);
  const goBack = () => void navigate('/bank-sync');

  return account ? (
    <LinkedAccountForm account={account} onDone={goBack} />
  ) : (
    <FormPage title={t('Bancos')} onBack={goBack}>
      <FormPageNote>
        <Trans>Account not found</Trans>
      </FormPageNote>
    </FormPage>
  );
}

function LinkedAccountForm({
  account,
  onDone,
}: {
  account: AccountEntity;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const locale = useLocale();
  const settings = useBankSyncAccountSettings(account.id);
  const unlinkAccount = useUnlinkAccountMutation();
  const lastRead = tsToRelativeTime(account.last_sync, locale);

  const onUnlink = () => {
    dispatch(
      pushModal({
        modal: {
          name: 'confirm-unlink-account',
          options: {
            accountName: account.name,
            isViewBankSyncSettings: true,
            onUnlink: () => {
              unlinkAccount.mutate({ id: account.id }, { onSuccess: onDone });
            },
          },
        },
      }),
    );
  };

  return (
    <FormPage
      title={account.name}
      onBack={onDone}
      onSave={() => {
        settings.saveSettings();
        onDone();
      }}
      head={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <BankTile name={account.name} size={62} />
          <Text style={{ fontSize: 16, fontWeight: 600 }} data-vrt-mask>
            {lastRead
              ? t('Lida {{when}}', { when: lastRead })
              : t('Ainda não foi lida')}
          </Text>
        </View>
      }
    >
      <BankSyncCheckboxOptions settings={settings} />
      <FormFold title={t('De onde vem cada campo')}>
        <View style={{ flexShrink: 0, padding: '4px 20px 14px' }}>
          <FieldMapping settings={settings} />
        </View>
      </FormFold>
      <PressLine look={FIELD_LOOK.remove} onPress={onUnlink}>
        <Trans>Unlink account</Trans>
      </PressLine>
    </FormPage>
  );
}
