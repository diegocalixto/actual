import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Amount } from '#components/kit/Amount';
import { HeadChip } from '#components/kit/PlaceHead';

/** Closer than this, the month is simply like the others. */
const SAME = 0.05;

/**
 * The spending against the months before, read up to the same day: how much
 * more or less, never a percentage that would have to say of what.
 */
export function UsualChip({
  spent,
  usual,
}: {
  spent: number;
  /** What the months before came to; `null` with none to compare. */
  usual: number | null;
}) {
  const { t } = useTranslation();
  if (usual === null || usual <= 0) {
    return null;
  }
  const difference = spent - usual;
  if (Math.abs(difference) < usual * SAME) {
    return (
      <HeadChip>
        <Trans>Como sempre</Trans>
      </HeadChip>
    );
  }
  return (
    <HeadChip icon={difference > 0 ? 'up' : 'down'}>
      <Amount
        value={Math.abs(difference)}
        isShort
        style={{ color: 'inherit' }}
      />{' '}
      {difference > 0 ? t('a mais que o normal') : t('a menos que o normal')}
    </HeadChip>
  );
}
