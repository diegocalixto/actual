import React from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import * as monthUtils from '@actual-app/core/shared/months';
import { getScheduledAmount } from '@actual-app/core/shared/schedules';
import type { ScheduleStatusType } from '@actual-app/core/shared/schedules';
import type { ScheduleEntity } from '@actual-app/core/types/models';

import { Amount } from '#components/kit/Amount';
import { Badge } from '#components/kit/Badge';
import { DueDay } from '#components/kit/DueDay';
import { usePayeeLook } from '#hooks/usePayeeLook';
import { usePayeesById } from '#hooks/usePayees';

/** What a schedule is called and drawn as: its own name, else who is paid. */
export function useScheduleFace(): (schedule: ScheduleEntity) => {
  name: string;
  look: ReturnType<ReturnType<typeof usePayeeLook>>;
} {
  const { t } = useTranslation();
  const { data: payees } = usePayeesById();
  const lookFor = usePayeeLook();

  return schedule => {
    const payee = schedule._payee ? payees?.[schedule._payee] : null;
    const name = schedule.name || payee?.name;
    return {
      name: name || t('Sem nome'),
      look: lookFor({ id: payee?.id, name }),
    };
  };
}

/** When it comes next, and a mark on one that did not come. */
export function ScheduleDay({
  schedule,
  status,
}: {
  schedule: ScheduleEntity;
  status: ScheduleStatusType | undefined;
}) {
  const { t } = useTranslation();
  if (status === 'completed') {
    return <Text>{t('concluído')}</Text>;
  }
  return schedule.next_date ? (
    <>
      <DueDay
        date={schedule.next_date}
        today={monthUtils.currentDay()}
        isLate={status === 'missed'}
      />
      {status === 'paid' && (
        <Badge icon="check" tone="good" label={t('Pago')} />
      )}
    </>
  ) : null;
}

/** What it costs, or brings: the middle of a range, where it is one. */
export function ScheduleAmount({ schedule }: { schedule: ScheduleEntity }) {
  const amount = getScheduledAmount(schedule._amount);
  return (
    <Amount
      value={Math.abs(amount || 0)}
      tone={amount > 0 ? 'good' : 'plain'}
      isBare
      isSigned={amount > 0}
    />
  );
}
