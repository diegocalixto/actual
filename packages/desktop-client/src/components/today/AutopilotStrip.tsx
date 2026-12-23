import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import {
  SvgCheckmark,
  SvgCheveronRight,
  SvgExclamationOutline,
} from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { Amount } from '#components/kit/Amount';

export type Alert = {
  id: string;
  tone: 'good' | 'warn' | 'bad' | 'accent';
  text: string;
  /** Printed at the end, so it hides with the other amounts. */
  amount?: number;
  onPress: () => void;
};

const TONES = {
  good: { ink: 'var(--dfl-positive)', ground: 'var(--kit-good-soft)' },
  warn: { ink: 'var(--kit-warn)', ground: 'var(--kit-warn-soft)' },
  bad: { ink: 'var(--dfl-negative)', ground: 'var(--kit-bad-soft)' },
  accent: { ink: 'var(--kit-accent)', ground: 'var(--kit-accent-soft)' },
} as const;

/** What asks for the user, one line each, or that nothing does. */
export function AutopilotStrip({ alerts }: { alerts: Alert[] }) {
  const { t } = useTranslation();
  return (
    <View role="list" aria-label={t('Avisos')} style={{ gap: 8 }}>
      {alerts.map(alert => (
        <AlertLine key={alert.id} alert={alert} />
      ))}
    </View>
  );
}

function AlertLine({ alert }: { alert: Alert }) {
  const { ink, ground } = TONES[alert.tone];
  const Icon = alert.tone === 'good' ? SvgCheckmark : SvgExclamationOutline;
  return (
    <View role="listitem">
      <Button
        variant="bare"
        onPress={alert.onPress}
        className={css({
          width: '100%',
          minHeight: 46,
          padding: '9px 14px',
          borderRadius: 14,
          border: 0,
          color: 'var(--dfl-text)',
          textAlign: 'left',
          whiteSpace: 'normal',
          backgroundColor: ground,
          '&[data-hovered], &[data-pressed]': {
            color: 'var(--dfl-text)',
            backgroundColor: ground,
            filter: 'brightness(1.15)',
          },
        })}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            width: '100%',
            gap: 10,
          }}
        >
          <Icon
            aria-hidden="true"
            width={16}
            height={16}
            style={{ flexShrink: 0, color: ink }}
          />
          <Text style={{ flex: 1, fontSize: 14, lineHeight: 1.35 }}>
            {alert.text}
          </Text>
          {alert.amount !== undefined && (
            <Amount
              value={alert.amount}
              style={{ fontSize: 14, fontWeight: 650 }}
            />
          )}
          <SvgCheveronRight
            aria-hidden="true"
            width={16}
            height={16}
            style={{ flexShrink: 0, color: 'var(--dfl-text-3)' }}
          />
        </View>
      </Button>
    </View>
  );
}
