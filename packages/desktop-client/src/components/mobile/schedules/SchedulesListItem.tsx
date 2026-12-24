import React from 'react';
import type { GridListItemProps } from 'react-aria-components';
import { Trans } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { theme } from '@actual-app/components/theme';
import type { ScheduleStatusType } from '@actual-app/core/shared/schedules';
import type { ScheduleEntity } from '@actual-app/core/types/models';
import type { WithRequired } from '@actual-app/core/types/util';

import { IconTile } from '#components/kit/IconTile';
import { RowContent } from '#components/kit/ListRow';
import type { Look } from '#components/kit/looks';
import { ActionableGridListItem } from '#components/mobile/ActionableGridListItem';
import {
  ScheduleAmount,
  ScheduleDay,
} from '#components/schedules/ScheduleLine';

type SchedulesListItemProps = {
  onDelete: () => void;
  status: ScheduleStatusType | undefined;
  face: { name: string; look: Look };
} & WithRequired<GridListItemProps<ScheduleEntity>, 'value'>;

export function SchedulesListItem({
  value: schedule,
  onDelete,
  status,
  face,
  ...props
}: SchedulesListItemProps) {
  return (
    <ActionableGridListItem
      id={schedule.id}
      value={schedule}
      textValue={face.name}
      actions={
        <Button
          variant="bare"
          onPress={onDelete}
          style={{ color: theme.errorText, width: '100%' }}
        >
          <Trans>Delete</Trans>
        </Button>
      }
      {...props}
    >
      <RowContent
        leading={<IconTile look={face.look} />}
        title={face.name}
        subtitle={<ScheduleDay schedule={schedule} status={status} />}
        value={<ScheduleAmount schedule={schedule} />}
      />
    </ActionableGridListItem>
  );
}
