import React from 'react';
import type { ReactNode } from 'react';
import { Trans } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { agreesWithBank } from '@actual-app/core/shared/autopilot/plan';

import { Amount } from '#components/kit/Amount';
import { hasBillDue } from '#insights/cardBill';
import type { WalletAccount } from '#insights/useInsights';

import { BankCheck } from './BankCheck';

/** A due date takes the place of the bank's agreement, not of a difference. */
function hasUntoldDifference({ card, check }: WalletAccount): boolean {
  return check !== null && !agreesWithBank(check) && hasBillDue(card);
}

export function hasCardNotes(entry: WalletAccount): boolean {
  return (entry.check?.inTransit ?? 0) > 0 || hasUntoldDifference(entry);
}

/** Why the bank's own app shows another figure for this card. */
export function CardNotes({ entry }: { entry: WalletAccount }) {
  const inTransit = entry.check?.inTransit ?? 0;
  return (
    <>
      {inTransit > 0 && (
        <Note>
          <Trans>Já tirei os</Trans> <Amount value={inTransit} tone="soft" />{' '}
          <Trans>que você pagou</Trans>
        </Note>
      )}
      {hasUntoldDifference(entry) && (
        <Note>
          <BankCheck check={entry.check} isCard />
        </Note>
      )}
    </>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        display: 'block',
        fontSize: 12.5,
        lineHeight: 1.4,
        color: 'var(--dfl-text-2)',
      }}
    >
      {children}
    </Text>
  );
}
