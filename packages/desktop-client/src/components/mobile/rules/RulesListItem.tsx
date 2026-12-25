import React from 'react';
import type { GridListItemProps } from 'react-aria-components';
import { Trans } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';

import { IconTile } from '#components/kit/IconTile';
import { LineIcon } from '#components/kit/LineIcon';
import { RowContent } from '#components/kit/ListRow';
import { ActionableGridListItem } from '#components/mobile/ActionableGridListItem';
import type { ReadRule } from '#hooks/useRuleReadings';

type RulesListItemProps = ReadRule &
  Pick<GridListItemProps<ReadRule>, 'onAction'> & { onDelete: () => void };

/** What it looks for, and under it what becomes of what it finds. */
export function RulesListItem({
  rule,
  reading: { look, when, then },
  onAction,
  onDelete,
}: RulesListItemProps) {
  return (
    <ActionableGridListItem
      id={rule.id}
      value={rule}
      textValue={when}
      onAction={onAction}
      actions={
        <Button
          variant="bare"
          onPress={onDelete}
          style={{ color: theme.errorText, width: '100%' }}
        >
          <Trans>Delete</Trans>
        </Button>
      }
    >
      <RowContent
        leading={<IconTile look={look} />}
        title={when}
        subtitle={
          <>
            <LineIcon name="arrow" size={15} weight={2.6} />
            <Text style={{ flex: 1, minWidth: 0 }}>{then}</Text>
          </>
        }
      />
    </ActionableGridListItem>
  );
}
