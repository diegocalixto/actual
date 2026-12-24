import React from 'react';
import { GridList, ListLayout, Virtualizer } from 'react-aria-components';
import { useTranslation } from 'react-i18next';

import type { TagEntity } from '@actual-app/core/types/models';

import { PAGE_FOOT } from '#components/appshell/shellTheme';
import { EmptyList } from '#components/tools/ToolList';

import { TagsListItem } from './TagsListItem';

type TagsListProps = {
  tags: TagEntity[];
  /** True when there are tags, but none pass the filter. */
  isFiltered: boolean;
  isLoading?: boolean;
  onTagPress: (tag: TagEntity) => void;
  onTagToggleHidden: (tag: TagEntity) => void;
  onTagDelete: (tag: TagEntity) => void;
};

export function TagsList({
  tags,
  isFiltered,
  isLoading = false,
  onTagPress,
  onTagToggleHidden,
  onTagDelete,
}: TagsListProps) {
  const { t } = useTranslation();

  if (tags.length === 0) {
    return (
      <EmptyList isLoading={isLoading}>
        {isFiltered
          ? t('No tags match your filter.')
          : t("Write #name in a transaction's notes to tag it.")}
      </EmptyList>
    );
  }

  return (
    <Virtualizer layout={ListLayout} layoutOptions={{ rowHeight: 68 }}>
      <GridList
        aria-label={t('Tags')}
        aria-busy={isLoading || undefined}
        items={tags}
        style={{
          flex: 1,
          padding: `10px 0 ${PAGE_FOOT}`,
          overflow: 'auto',
        }}
      >
        {tag => (
          <TagsListItem
            value={tag}
            onAction={() => onTagPress(tag)}
            onToggleHidden={() => onTagToggleHidden(tag)}
            onDelete={() => onTagDelete(tag)}
          />
        )}
      </GridList>
    </Virtualizer>
  );
}
