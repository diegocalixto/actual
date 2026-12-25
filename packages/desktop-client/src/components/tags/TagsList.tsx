import React from 'react';

import type { TagEntity } from '@actual-app/core/types/models';

import { Table, useTableNavigator } from '#components/table';

import { TAG_ROW_HEIGHT, TagRow } from './TagRow';

type TagsListProps = {
  tags: TagEntity[];
  hoveredTag?: string;
  onHover: (id?: string) => void;
};

export function TagsList({ tags, hoveredTag, onHover }: TagsListProps) {
  const tableNavigator = useTableNavigator(tags, [
    'select',
    'color',
    'description',
  ]);

  return (
    <Table
      navigator={tableNavigator}
      items={tags}
      rowHeight={TAG_ROW_HEIGHT}
      backgroundColor="transparent"
      renderItem={({ item: tag, focusedField, onEdit }) => {
        const hovered = hoveredTag === tag.id;

        return (
          <TagRow
            key={tag.id}
            tag={tag}
            hovered={hovered}
            onHover={onHover}
            focusedField={focusedField}
            onEdit={onEdit}
          />
        );
      }}
    />
  );
}
