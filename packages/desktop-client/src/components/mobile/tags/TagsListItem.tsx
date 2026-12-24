import React from 'react';
import type { GridListItemProps } from 'react-aria-components';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { TagEntity } from '@actual-app/core/types/models';
import type { WithRequired } from '@actual-app/core/types/util';

import { IconTile } from '#components/kit/IconTile';
import { RowContent } from '#components/kit/ListRow';
import { ActionableGridListItem } from '#components/mobile/ActionableGridListItem';

/** For a tag no colour was chosen for. */
const TAG_COLOR = '#a8527f';

type TagsListItemProps = {
  onToggleHidden: () => void;
  onDelete: () => void;
} & WithRequired<GridListItemProps<TagEntity>, 'value'>;

export function TagsListItem({
  value: tag,
  onToggleHidden,
  onDelete,
  ...props
}: TagsListItemProps) {
  const { t } = useTranslation();

  return (
    <ActionableGridListItem
      id={tag.id}
      value={tag}
      textValue={`#${tag.tag}`}
      actionsWidth={200}
      actions={({ close }) => (
        <View style={{ flexDirection: 'row', flex: 1 }}>
          <Button
            variant="bare"
            onPress={() => {
              close();
              onToggleHidden();
            }}
            style={{
              color: theme.pillText,
              backgroundColor: theme.pillBackground,
              flex: 1,
              minHeight: 44,
              borderRadius: 0,
            }}
          >
            {tag.hidden ? <Trans>Unhide</Trans> : <Trans>Hide</Trans>}
          </Button>
          <Button
            variant="bare"
            onPress={() => {
              close();
              onDelete();
            }}
            style={{
              color: theme.errorText,
              flex: 1,
              minHeight: 44,
              borderRadius: 0,
            }}
          >
            <Trans>Delete</Trans>
          </Button>
        </View>
      )}
      {...props}
    >
      <View style={{ flex: 1, minWidth: 0, opacity: tag.hidden ? 0.6 : 1 }}>
        <RowContent
          leading={
            <IconTile look={{ glyph: 'tag', color: tag.color ?? TAG_COLOR }} />
          }
          title={`#${tag.tag}`}
          subtitle={
            [tag.hidden && t('Hidden'), tag.description]
              .filter(Boolean)
              .join(' · ') || undefined
          }
        />
      </View>
    </ActionableGridListItem>
  );
}
