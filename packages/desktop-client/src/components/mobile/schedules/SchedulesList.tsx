import React from 'react';
import { GridList, ListLayout, Virtualizer } from 'react-aria-components';
import { Trans, useTranslation } from 'react-i18next';

import { View } from '@actual-app/components/view';
import type { ScheduleStatusType } from '@actual-app/core/shared/schedules';
import type { ScheduleEntity } from '@actual-app/core/types/models';

import { PAGE_FOOT } from '#components/appshell/shellTheme';
import { KitButton } from '#components/kit/KitButton';
import { useScheduleFace } from '#components/schedules/ScheduleLine';
import { EmptyList } from '#components/tools/ToolList';

import { SchedulesListItem } from './SchedulesListItem';

type SchedulesListProps = {
  schedules: readonly ScheduleEntity[];
  isLoading: boolean;
  statuses: Map<ScheduleEntity['id'], ScheduleStatusType>;
  onSchedulePress: (schedule: ScheduleEntity) => void;
  onScheduleDelete: (schedule: ScheduleEntity) => void;
  /** Where some are done and out of the list: the way to see them. */
  onShowCompleted?: () => void;
};

export function SchedulesList({
  schedules,
  isLoading,
  statuses,
  onSchedulePress,
  onScheduleDelete,
  onShowCompleted,
}: SchedulesListProps) {
  const { t } = useTranslation();
  const faceOf = useScheduleFace();
  const showCompleted = onShowCompleted && (
    <View style={{ flexShrink: 0, alignItems: 'center', padding: 12 }}>
      <KitButton onPress={onShowCompleted}>{t('Ver concluídos')}</KitButton>
    </View>
  );

  if (schedules.length === 0) {
    return (
      <>
        <EmptyList isLoading={isLoading}>
          <Trans>Nenhum agendamento</Trans>
        </EmptyList>
        {showCompleted}
      </>
    );
  }

  return (
    <View style={{ flex: 1, overflow: 'auto', padding: `10px 0 ${PAGE_FOOT}` }}>
      <Virtualizer layout={ListLayout} layoutOptions={{ rowHeight: 68 }}>
        <GridList
          aria-label={t('Schedules')}
          aria-busy={isLoading || undefined}
          items={schedules}
          dependencies={[faceOf]}
        >
          {schedule => (
            <SchedulesListItem
              value={schedule}
              face={faceOf(schedule)}
              status={statuses.get(schedule.id)}
              onAction={() => onSchedulePress(schedule)}
              onDelete={() => onScheduleDelete(schedule)}
            />
          )}
        </GridList>
      </Virtualizer>
      {showCompleted}
    </View>
  );
}
