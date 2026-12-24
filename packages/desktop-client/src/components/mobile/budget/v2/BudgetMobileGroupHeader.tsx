import React from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Text } from '@actual-app/components/text';
import { TextOneLine } from '@actual-app/components/text-one-line';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { Amount } from '#components/kit/Amount';
import { LineIcon } from '#components/kit/LineIcon';

import { budgetLayout } from './BudgetMobileStyle';

type HeaderFigure = {
  value: number | null;
  /** Said only where the line holds two figures. */
  caption?: ReactNode;
};

type BudgetMobileGroupHeaderProps = {
  name: string;
  /** The group's plan, or, without one, what it took. */
  primary: HeaderFigure;
  /** What is left of the plan. */
  secondary?: HeaderFigure;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onEditGroup: () => void;
  isHidden: boolean;
  /** Expense groups are reorderable; the income group is not. */
  hasDragHandle: boolean;
};

/**
 * The line that opens a group, with the engine's own totals for it. Pressing
 * the line folds the group, pressing the name opens the group's menu. The name
 * comes first: when it and the figures do not fit side by side, the figures
 * take a line of their own.
 */
export function BudgetMobileGroupHeader({
  name,
  primary,
  secondary,
  isCollapsed,
  onToggleCollapse,
  onEditGroup,
  isHidden,
  hasDragHandle,
}: BudgetMobileGroupHeaderProps) {
  const { t } = useTranslation();

  return (
    <View
      data-testid="category-group-row"
      onClick={onToggleCollapse}
      style={{
        cursor: 'pointer',
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 14,
        minHeight: budgetLayout.touchTarget,
        paddingRight: budgetLayout.touchTarget - 8,
        opacity: isHidden ? 0.5 : undefined,
      }}
    >
      {hasDragHandle && (
        <Button
          slot="drag"
          // The handle react-aria's drag hooks look for.
          style={{
            opacity: 0,
            width: 1,
            height: 1,
            position: 'absolute',
            overflow: 'hidden',
          }}
        />
      )}

      <Button
        variant="bare"
        onPress={onEditGroup}
        aria-label={t('Abrir menu do grupo {{name}}', { name })}
        className={css({
          minWidth: budgetLayout.touchTarget,
          maxWidth: '100%',
          minHeight: budgetLayout.touchTarget,
          padding: '0 4px',
          justifyContent: 'flex-start',
          borderRadius: 12,
          '&[data-hovered], &[data-pressed]': {
            backgroundColor: 'var(--dfl-inset)',
          },
        })}
      >
        <TextOneLine
          data-testid="category-group-name"
          style={{
            fontSize: 15,
            fontWeight: 650,
            color: 'var(--dfl-text-2)',
          }}
        >
          {name}
        </TextOneLine>
      </Button>

      <View
        style={{
          flexShrink: 0,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          // To the far end of whichever line they land on.
          marginLeft: 'auto',
        }}
      >
        <GroupFigure figure={primary} />
        {secondary && <GroupFigure figure={secondary} />}
      </View>

      <Button
        variant="bare"
        aria-expanded={!isCollapsed}
        aria-label={t('Recolher ou expandir o grupo {{name}}', { name })}
        onPress={onToggleCollapse}
        className={css({
          position: 'absolute',
          top: 0,
          right: -8,
          width: budgetLayout.touchTarget,
          height: budgetLayout.touchTarget,
          padding: 0,
          borderRadius: 999,
          color: 'var(--dfl-text-3)',
          '&[data-hovered], &[data-pressed]': {
            backgroundColor: 'var(--dfl-inset)',
          },
          '& svg': {
            transition: 'transform .12s',
            transform: isCollapsed ? undefined : 'rotate(90deg)',
          },
        })}
      >
        <LineIcon name="next" size={18} weight={2.6} />
      </Button>
    </View>
  );
}

function GroupFigure({ figure }: { figure: HeaderFigure }) {
  return (
    <View style={{ flexShrink: 0, alignItems: 'flex-end' }}>
      <Amount
        value={figure.value}
        isBare
        tone="soft"
        style={{ fontSize: 15, fontWeight: 650 }}
      />
      {figure.caption && (
        <Text style={{ fontSize: 12, color: 'var(--dfmb-label)' }}>
          {figure.caption}
        </Text>
      )}
    </View>
  );
}
