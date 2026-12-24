import React, { memo, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { RuleEntity } from '@actual-app/core/types/models';
import { css } from '@emotion/css';

import { IconTile } from '#components/kit/IconTile';
import { LineIcon } from '#components/kit/LineIcon';
import { Row, SelectCell } from '#components/table';
import { useContextMenu } from '#hooks/useContextMenu';
import type { ReadRule } from '#hooks/useRuleReadings';
import { useSelectedDispatch } from '#hooks/useSelected';
import { isScheduleRule } from '#util/readRule';

type RuleRowProps = ReadRule & {
  isHovered: boolean;
  isSelected: boolean;
  onHover: (id: string | null) => void;
  onEdit: (rule: RuleEntity) => void;
  onDelete: (rule: RuleEntity) => void;
};

const lineClass = css({
  flex: 1,
  minWidth: 0,
  gap: 16,
  justifyContent: 'flex-start',
  padding: '9px 12px 9px 6px',
  border: 0,
  borderRadius: 14,
  textAlign: 'left',
  whiteSpace: 'normal',
  '&, &[data-hovered], &[data-pressed]': {
    color: 'inherit',
    backgroundColor: 'transparent',
  },
});

const wordsStyle = {
  flex: 1,
  minWidth: 0,
  fontSize: 15,
  overflowWrap: 'anywhere',
} as const;

/** What it looks for, an arrow, and what becomes of what it finds. */
export const RuleRow = memo(
  ({
    rule,
    reading: { look, when, then },
    isHovered,
    isSelected,
    onHover,
    onEdit,
    onDelete,
  }: RuleRowProps) => {
    const { t } = useTranslation();
    const dispatchSelected = useSelectedDispatch();
    const triggerRef = useRef<HTMLDivElement>(null);

    useContextMenu({
      triggerRef,
      items: [
        { name: 'edit', text: t('Edit'), onClick: () => onEdit(rule) },
        !isScheduleRule(rule) && {
          name: 'delete',
          text: t('Delete'),
          onClick: () => onDelete(rule),
        },
      ],
    });

    return (
      <Row
        ref={triggerRef}
        height="auto"
        style={{
          minHeight: 56,
          alignItems: 'stretch',
          color: theme.tableText,
          backgroundColor: isSelected
            ? theme.tableRowBackgroundHighlight
            : isHovered
              ? theme.tableRowBackgroundHover
              : undefined,
        }}
        onMouseEnter={() => onHover(rule.id)}
        onMouseLeave={() => onHover(null)}
      >
        <SelectCell
          exposed={isHovered || isSelected}
          focused
          onSelect={event => {
            dispatchSelected({
              type: 'select',
              id: rule.id,
              isRangeSelect: event.shiftKey,
            });
          }}
          selected={isSelected}
          style={{ width: 30, border: 0 }}
        />
        <Button
          variant="bare"
          onPress={() => onEdit(rule)}
          className={lineClass}
        >
          <IconTile look={look} size={38} />
          <Text style={{ ...wordsStyle, fontWeight: 600 }}>{when}</Text>
          <View style={{ color: theme.pageTextSubdued }}>
            <LineIcon name="arrow" size={18} weight={2.4} />
          </View>
          <Text style={wordsStyle}>{then}</Text>
        </Button>
      </Row>
    );
  },
);

RuleRow.displayName = 'RuleRow';
