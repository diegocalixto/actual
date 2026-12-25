import React from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '#components/kit/PlaceHead';
import { useNavigate } from '#hooks/useNavigate';

type AddTransactionButtonProps = {
  to?: string;
  accountId?: string;
  categoryId?: string;
};

export function AddTransactionButton({
  to = '/transactions/new',
  accountId,
  categoryId,
}: AddTransactionButtonProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <IconButton
      icon="plus"
      label={t('Add transaction')}
      onPress={() => void navigate(to, { state: { accountId, categoryId } })}
    />
  );
}
