import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';

import { LineIcon } from '#components/kit/LineIcon';
import { useSyncedPref } from '#hooks/useSyncedPref';

/**
 * The eye in a phone's top bar: hides every amount, or brings them back.
 *
 * It flips the same preference the desktop header's eye does, so there is one
 * privacy mode and it follows the person from screen to screen and from device
 * to device. Nothing is kept here.
 *
 * The name stays "Ocultar valores" and the pressed state says whether it is on.
 * A name that swapped with the state would have a screen reader announce the
 * opposite of what the button currently does. For everyone else the state is
 * carried twice, by the mark and by the ground behind it.
 */
export function MobilePrivacyToggle() {
  const { t } = useTranslation();
  const [isPrivacyEnabledPref, setPrivacyEnabledPref] =
    useSyncedPref('isPrivacyEnabled');
  const isPrivacyEnabled = String(isPrivacyEnabledPref) === 'true';

  return (
    <Button
      variant="bare"
      aria-label={t('Ocultar valores')}
      aria-pressed={isPrivacyEnabled}
      onPress={() => setPrivacyEnabledPref(String(!isPrivacyEnabled))}
      style={{
        width: 44,
        height: 44,
        padding: 0,
        borderRadius: 999,
        backgroundColor: isPrivacyEnabled
          ? 'rgba(255, 255, 255, 0.2)'
          : undefined,
      }}
    >
      <LineIcon name={isPrivacyEnabled ? 'eyeOff' : 'eye'} size={24} />
    </Button>
  );
}
