import React from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Trans } from 'react-i18next';

import { BackButton } from '#components/appshell/BackButton';
import { useNavigate } from '#hooks/useNavigate';

type MobileBackButtonProps = Omit<
  ComponentPropsWithoutRef<typeof BackButton>,
  'children'
>;

export function MobileBackButton({ onPress, ...props }: MobileBackButtonProps) {
  const navigate = useNavigate();
  return (
    <BackButton onPress={onPress || (() => navigate(-1))} {...props}>
      <Trans>Back</Trans>
    </BackButton>
  );
}
