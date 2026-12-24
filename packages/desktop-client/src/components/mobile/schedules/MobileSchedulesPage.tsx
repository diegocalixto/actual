import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { send } from '@actual-app/core/platform/client/connection';
import { q } from '@actual-app/core/shared/query';
import type { ScheduleEntity } from '@actual-app/core/types/models';

import { IconButton } from '#components/kit/PlaceHead';
import { ToolPage } from '#components/tools/ToolPage';
import { useNavigate } from '#hooks/useNavigate';
import { useScheduleFilter } from '#hooks/useScheduleFilter';
import { useSchedules } from '#hooks/useSchedules';
import { useUndo } from '#hooks/useUndo';
import { addNotification } from '#notifications/notificationsSlice';
import { useDispatch } from '#redux';

import { SchedulesList } from './SchedulesList';

export function MobileSchedulesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showUndoNotification } = useUndo();
  const [filter, setFilter] = useState('');
  const [showCompleted, setShowCompleted] = useState(false);

  const schedulesQuery = useMemo(() => q('schedules').select('*'), []);
  const {
    isLoading: isSchedulesLoading,
    schedules,
    statuses,
  } = useSchedules({ query: schedulesQuery });

  const found = useScheduleFilter(schedules, filter);
  const hasCompletedSchedules = found.some(schedule => schedule.completed);
  const filteredSchedules = showCompleted
    ? found
    : found.filter(schedule => !schedule.completed);

  const handleSchedulePress = useCallback(
    (schedule: ScheduleEntity) => {
      void navigate(`/schedules/${schedule.id}`);
    },
    [navigate],
  );

  const handleScheduleDelete = useCallback(
    async (schedule: ScheduleEntity) => {
      try {
        await send('schedule/delete', { id: schedule.id });
        showUndoNotification({
          message: t('Schedule deleted successfully'),
        });
      } catch (error) {
        console.error('Failed to delete schedule:', error);
        dispatch(
          addNotification({
            notification: {
              type: 'error',
              message: t('Failed to delete schedule. Please try again.'),
            },
          }),
        );
      }
    },
    [dispatch, showUndoNotification, t],
  );

  return (
    <ToolPage
      title={t('Schedules')}
      search={{
        label: t('Filter schedules…'),
        value: filter,
        onSearch: setFilter,
      }}
      actions={
        <IconButton
          icon="plus"
          label={t('Add new schedule')}
          onPress={() => void navigate('/schedules/new')}
        />
      }
    >
      <SchedulesList
        schedules={filteredSchedules}
        isLoading={isSchedulesLoading}
        statuses={statuses}
        onSchedulePress={handleSchedulePress}
        onScheduleDelete={handleScheduleDelete}
        onShowCompleted={
          hasCompletedSchedules && !showCompleted
            ? () => setShowCompleted(true)
            : undefined
        }
      />
    </ToolPage>
  );
}
