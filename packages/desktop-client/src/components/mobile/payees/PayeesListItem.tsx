import React from 'react';
import type { GridListItemProps } from 'react-aria-components';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { PayeeEntity } from '@actual-app/core/types/models';
import type { WithRequired } from '@actual-app/core/types/util';

import { IconTile } from '#components/kit/IconTile';
import { RowContent } from '#components/kit/ListRow';
import type { Look } from '#components/kit/looks';
import { ActionableGridListItem } from '#components/mobile/ActionableGridListItem';

type PayeesListItemProps = {
  look: Look;
  ruleCount: number;
  onDelete: () => void;
  onViewRules: () => void;
} & WithRequired<GridListItemProps<PayeeEntity>, 'value'>;

export function PayeesListItem({
  value: payee,
  look,
  ruleCount,
  onDelete,
  onViewRules,
  ...props
}: PayeesListItemProps) {
  const { t } = useTranslation();

  return (
    <ActionableGridListItem
      id={payee.id}
      value={payee}
      textValue={payee.name}
      actionsWidth={200}
      actions={
        <View style={{ flexDirection: 'row', flex: 1 }}>
          <Button
            variant="bare"
            onPress={onViewRules}
            style={{
              color: theme.pillText,
              backgroundColor: theme.pillBackground,
              flex: 1,
              borderRadius: 0,
            }}
          >
            {ruleCount > 0 ? (
              <Trans>View rules</Trans>
            ) : (
              <Trans>Create rule</Trans>
            )}
          </Button>
          <Button
            variant="bare"
            onPress={onDelete}
            style={{ color: theme.errorText, flex: 1, borderRadius: 0 }}
          >
            <Trans>Delete</Trans>
          </Button>
        </View>
      }
      {...props}
    >
      <RowContent
        leading={<IconTile look={look} />}
        title={payee.name}
        subtitle={
          ruleCount > 0 && t('{{count}} associated rules', { count: ruleCount })
        }
      />
    </ActionableGridListItem>
  );
}
