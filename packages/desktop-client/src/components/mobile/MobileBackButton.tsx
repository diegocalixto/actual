import React from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { useTranslation } from 'react-i18next';

import { BackButton } from '#components/appshell/BackButton';
import { useNavigate } from '#hooks/useNavigate';

type MobileBackButtonProps = Omit<
  ComponentPropsWithoutRef<typeof BackButton>,
  'label'
>;

export function MobileBackButton({ onPress, ...props }: MobileBackButtonProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <BackButton
      label={t('Back')}
      onPress={onPress || (() => navigate(-1))}
      {...props}
    />
  );
}
