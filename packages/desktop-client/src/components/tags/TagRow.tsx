import React, { memo, useRef } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { theme } from '@actual-app/components/theme';
import type { TagEntity } from '@actual-app/core/types/models';

import {
  Cell,
  CellButton,
  InputCell,
  Row,
  SelectCell,
} from '#components/table';
import { useContextMenu } from '#hooks/useContextMenu';
import { useNavigate } from '#hooks/useNavigate';
import { useProperFocus } from '#hooks/useProperFocus';
import { useSelectedDispatch, useSelectedItems } from '#hooks/useSelected';
import {
  useDeleteTagsMutation,
  useHideTagsMutation,
  useUnhideTagsMutation,
  useUpdateTagMutation,
} from '#tags';

import { TagEditor } from './TagEditor';

export const TAG_ROW_HEIGHT = 46;

type TagRowProps = {
  tag: TagEntity;
  hovered?: boolean;
  onHover: (id?: string) => void;
  focusedField: string | null;
  onEdit: (id: string, field: string) => void;
};

export const TagRow = memo(
  ({ tag, hovered, onHover, focusedField, onEdit }: TagRowProps) => {
    const { t } = useTranslation();
    const dispatchSelected = useSelectedDispatch();
    const selectedIds = useSelectedItems();
    const selected = selectedIds.has(tag.id);

    const colorButtonRef = useRef(null);
    useProperFocus(colorButtonRef, focusedField === 'color');
    const resetButtonRef = useRef(null);
    useProperFocus(resetButtonRef, focusedField === 'select');

    const triggerRef = useRef(null);
    const navigate = useNavigate();
    const { mutate: updateTag } = useUpdateTagMutation();
    const { mutate: deleteTags } = useDeleteTagsMutation();
    const { mutate: hideTags } = useHideTagsMutation();
    const { mutate: unhideTags } = useUnhideTagsMutation();

    const onUpdate = (description: string) => {
      updateTag({ tag: { ...tag, description } });
    };

    const onShowActivity = () => {
      const filterConditions = [
        {
          field: 'notes',
          op: 'hasTags',
          value: `#${tag.tag}`,
          type: 'string',
        },
      ];
      void navigate('/accounts', {
        state: {
          goBack: true,
          filterConditions,
        },
      });
    };

    const contextActionIds = selected ? Array.from(selectedIds) : [tag.id];

    useContextMenu({
      triggerRef,
      items: [
        {
          name: 'delete',
          text: t('Delete'),
          onClick: () => deleteTags({ ids: contextActionIds }),
        },
        tag.hidden
          ? {
              name: 'unhide',
              text: t('Unhide'),
              onClick: () => unhideTags({ ids: contextActionIds }),
            }
          : {
              name: 'hide',
              text: t('Hide'),
              onClick: () => hideTags({ ids: contextActionIds }),
            },
      ],
    });

    return (
      <Row
        ref={triggerRef}
        data-test-id={tag.id}
        height={TAG_ROW_HEIGHT}
        style={{
          backgroundColor: selected
            ? theme.tableRowBackgroundHighlight
            : hovered
              ? theme.tableRowBackgroundHover
              : undefined,
        }}
        collapsed
        onMouseEnter={() => onHover(tag.id)}
        onMouseLeave={() => onHover()}
      >
        <SelectCell
          exposed={hovered || selected || focusedField === 'select'}
          focused={focusedField === 'select'}
          onSelect={e => {
            dispatchSelected({
              type: 'select',
              id: tag.id,
              isRangeSelect: e.shiftKey,
            });
          }}
          selected={selected}
        />

        <Cell width={250} plain style={{ padding: '5px', display: 'block' }}>
          <TagEditor tag={tag} ref={colorButtonRef} />
        </Cell>

        <InputCell
          width="flex"
          name="description"
          textAlign="flex"
          exposed={focusedField === 'description'}
          onExpose={name => onEdit(tag.id, name)}
          value={tag.description || ''}
          valueStyle={{ opacity: tag.hidden ? 0.5 : undefined }}
          inputProps={{
            value: tag.description || '',
            onUpdate,
            placeholder: t('No description'),
          }}
        />

        <Cell width="auto" style={{ padding: '0 14px' }} plain>
          <CellButton
            style={{
              padding: '5px 12px',
              borderRadius: 999,
              backgroundColor: theme.pillBackground,
              color: theme.pillText,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              opacity: tag.hidden ? 0.5 : undefined,
            }}
            onSelect={onShowActivity}
          >
            <Trans>View Transactions</Trans>
          </CellButton>
        </Cell>
      </Row>
    );
  },
);

TagRow.displayName = 'TagRow';
