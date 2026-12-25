import React, { useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { ScheduleStatuses } from '@actual-app/core/shared/schedules';
import type { ScheduleEntity } from '@actual-app/core/types/models';

import { IconTile } from '#components/kit/IconTile';
import { LineIcon } from '#components/kit/LineIcon';
import type { Look } from '#components/kit/looks';
import { Field, Row, Table, TableHeader } from '#components/table';
import { DisplayId } from '#components/util/DisplayId';
import { useContextMenu } from '#hooks/useContextMenu';
import { useScheduleFilter } from '#hooks/useScheduleFilter';

import { ScheduleAmount, ScheduleDay, useScheduleFace } from './ScheduleLine';

export const ROW_HEIGHT = 58;
const HEADER_HEIGHT = 40;
const DATE_WIDTH = 150;
const AMOUNT_WIDTH = 120;
const MENU_WIDTH = 52;

export type ScheduleItemAction =
  | 'post-transaction'
  | 'post-transaction-today'
  | 'skip'
  | 'complete'
  | 'restart'
  | 'delete';

type OnAction = (action: ScheduleItemAction, id: ScheduleEntity['id']) => void;

type SchedulesTableProps = {
  isLoading?: boolean;
  schedules: readonly ScheduleEntity[];
  statuses: ScheduleStatuses;
  filter: string;
  /** Whether the ones that are over can be brought into the list. */
  allowCompleted: boolean;
  onSelect: (id: ScheduleEntity['id']) => void;
  /** Left out where a schedule is only being picked. */
  onAction?: OnAction;
  style?: CSSProperties;
};

type CompletedItem = { id: 'show-completed' };
const SHOW_COMPLETED: CompletedItem = { id: 'show-completed' };

function ScheduleRow({
  schedule,
  face,
  status,
  onSelect,
  onAction,
}: {
  schedule: ScheduleEntity;
  face: { name: string; look: Look };
  status: ReturnType<ScheduleStatuses['get']>;
} & Pick<SchedulesTableProps, 'onSelect' | 'onAction'>) {
  const { t } = useTranslation();
  const rowRef = useRef<HTMLDivElement>(null);
  const isCompleted = status === 'completed';
  const item = (name: ScheduleItemAction, text: string, hidden = false) => ({
    name,
    text,
    hidden,
    onClick: () => onAction?.(name, schedule.id),
  });

  const { handleContextMenu } = useContextMenu({
    triggerRef: rowRef,
    enabled: onAction !== undefined,
    items: [
      item('post-transaction', t('Post transaction')),
      item('post-transaction-today', t('Post transaction today')),
      item('restart', t('Restart'), !isCompleted),
      item('skip', t('Skip next scheduled date'), isCompleted),
      item('complete', t('Complete'), isCompleted),
      item('delete', t('Delete')),
    ],
  });

  return (
    <Row
      ref={rowRef}
      height={ROW_HEIGHT}
      inset={12}
      onClick={() => onSelect(schedule.id)}
      style={{
        cursor: 'pointer',
        color: theme.tableText,
        opacity: isCompleted ? 0.6 : 1,
        ':hover': { backgroundColor: theme.tableRowBackgroundHover },
      }}
    >
      <Field width="flex" name="name" truncate={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
          <IconTile look={face.look} size={38} />
          <Text
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 15,
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {face.name}
          </Text>
        </View>
      </Field>
      <Field
        width="flex"
        name="account"
        style={{ fontSize: 14, color: theme.pageTextLight }}
      >
        <DisplayId type="accounts" id={schedule._account} />
      </Field>
      <Field
        width={DATE_WIDTH}
        name="date"
        truncate={false}
        style={{ fontSize: 14 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ScheduleDay schedule={schedule} status={status} />
        </View>
      </Field>
      <Field
        width={AMOUNT_WIDTH}
        name="amount"
        style={{ fontSize: 15, fontWeight: 650, textAlign: 'right' }}
      >
        <ScheduleAmount schedule={schedule} />
      </Field>
      {onAction && (
        <Field
          width={MENU_WIDTH}
          name="actions"
          truncate={false}
          style={{ alignItems: 'flex-end' }}
        >
          <Button
            variant="bare"
            aria-label={t('Menu')}
            onPress={handleContextMenu}
            style={{ width: 36, height: 36, borderRadius: 999 }}
          >
            <LineIcon name="more" size={18} />
          </Button>
        </Field>
      )}
    </Row>
  );
}

export function SchedulesTable({
  isLoading,
  schedules,
  statuses,
  filter,
  allowCompleted,
  onSelect,
  onAction,
  style,
}: SchedulesTableProps) {
  const { t } = useTranslation();
  const faceOf = useScheduleFace();
  const [isShowingCompleted, setIsShowingCompleted] = useState(false);
  const found = useScheduleFilter(schedules, filter);
  const open = found.filter(schedule => !schedule.completed);
  const hasMore = allowCompleted && open.length < found.length;
  const items: (ScheduleEntity | CompletedItem)[] = !hasMore
    ? open
    : isShowingCompleted
      ? [...found]
      : [...open, SHOW_COMPLETED];

  return (
    <View style={{ flex: 1, minHeight: 0, ...style }}>
      <TableHeader
        height={HEADER_HEIGHT}
        inset={12}
        style={{ backgroundColor: 'transparent' }}
      >
        <Field width="flex">
          <Trans>Name</Trans>
        </Field>
        <Field width="flex">
          <Trans>Account</Trans>
        </Field>
        <Field width={DATE_WIDTH}>
          <Trans>Próxima</Trans>
        </Field>
        <Field width={AMOUNT_WIDTH} style={{ textAlign: 'right' }}>
          <Trans>Amount</Trans>
        </Field>
        {onAction && <Field width={MENU_WIDTH} />}
      </TableHeader>
      <Table<ScheduleEntity | CompletedItem>
        loading={isLoading}
        rowHeight={ROW_HEIGHT}
        backgroundColor="transparent"
        style={{ flex: 1 }}
        items={items}
        renderItem={({ item }) =>
          'completed' in item ? (
            <ScheduleRow
              schedule={item}
              face={faceOf(item)}
              status={statuses.get(item.id)}
              onSelect={onSelect}
              onAction={onAction}
            />
          ) : (
            <Row height={ROW_HEIGHT} style={{ justifyContent: 'center' }}>
              <Button
                variant="bare"
                onPress={() => setIsShowingCompleted(true)}
                style={{ padding: '0 18px', color: theme.pageTextLight }}
              >
                <Trans>Ver concluídos</Trans>
              </Button>
            </Row>
          )
        }
        renderEmpty={filter ? t('No matching schedules') : t('No schedules')}
      />
    </View>
  );
}
