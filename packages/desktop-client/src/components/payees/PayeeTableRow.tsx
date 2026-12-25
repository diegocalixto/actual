// @ts-strict-ignore
import { memo, useMemo, useRef } from 'react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';

import { SvgBookmark, SvgLightBulb } from '@actual-app/components/icons/v1';
import { theme } from '@actual-app/components/theme';
import { Tooltip } from '@actual-app/components/tooltip';
import type { PayeeEntity } from '@actual-app/core/types/models';

import { IconTile } from '#components/kit/IconTile';
import type { Look } from '#components/kit/looks';
import {
  Cell,
  CellButton,
  InputCell,
  Row,
  SelectCell,
} from '#components/table';
import { useContextMenu } from '#hooks/useContextMenu';
import { useSelectedDispatch, useSelectedItems } from '#hooks/useSelected';
import { useSyncedPref } from '#hooks/useSyncedPref';

export const PAYEE_ROW_HEIGHT = 48;

type RuleButtonProps = {
  ruleCount: number;
  isShown: boolean;
  focused: boolean;
  onEdit: () => void;
  onClick: () => void;
};

/** The rules of a payee, where it has any; the way to a first one, on hover. */
function RuleButton({
  ruleCount,
  isShown,
  focused,
  onEdit,
  onClick,
}: RuleButtonProps) {
  const { t } = useTranslation();
  return (
    <Cell
      name="rule-count"
      width="auto"
      focused={focused}
      style={{ padding: '0 14px', border: 0 }}
      plain
    >
      <CellButton
        style={{
          padding: '5px 12px',
          borderRadius: 999,
          backgroundColor: theme.pillBackground,
          color: theme.pillText,
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
          opacity: ruleCount > 0 || isShown || focused ? 1 : 0,
        }}
        onEdit={onEdit}
        onSelect={onClick}
      >
        {ruleCount > 0
          ? t('{{count}} associated rules', { count: ruleCount })
          : t('Create rule')}
      </CellButton>
    </Cell>
  );
}

type EditablePayeeFields = keyof Pick<
  PayeeEntity,
  'name' | 'favorite' | 'learn_categories'
>;

type PayeeTableRowProps = {
  payee: PayeeEntity;
  look: Look;
  ruleCount: number;
  selected: boolean;
  hovered: boolean;
  editing: boolean;
  focusedField: string;
  onHover?: (id: PayeeEntity['id']) => void;
  onEdit: (id: PayeeEntity['id'], field: string) => void;
  onUpdate: <T extends EditablePayeeFields>(
    id: PayeeEntity['id'],
    field: T,
    value: PayeeEntity[T],
  ) => void;
  onDelete: (ids: PayeeEntity['id'][]) => void;
  onViewRules: (id: PayeeEntity['id']) => void;
  onCreateRule: (id: PayeeEntity['id']) => void;
  style?: CSSProperties;
};

export const PayeeTableRow = memo(
  ({
    payee,
    look,
    ruleCount,
    selected,
    hovered,
    editing,
    focusedField,
    onViewRules,
    onCreateRule,
    onHover,
    onDelete,
    onEdit,
    onUpdate,
    style,
  }: PayeeTableRowProps) => {
    const { id } = payee;
    const dispatchSelected = useSelectedDispatch();
    const selectedItems = useSelectedItems();
    const selectedIds = useMemo(() => {
      const ids =
        selectedItems && selectedItems.size > 0 ? selectedItems : [payee.id];
      return Array.from(new Set(ids));
    }, [payee, selectedItems]);

    const backgroundFocus = hovered || focusedField === 'select';
    const [learnCategories = 'true'] = useSyncedPref('learn-categories');
    const isLearnCategoriesEnabled = String(learnCategories) === 'true';

    const { t } = useTranslation();

    const triggerRef = useRef(null);
    useContextMenu({
      triggerRef,
      items: [
        {
          name: 'delete',
          text: t('Delete'),
          onClick: () => onDelete(selectedIds),
          hidden: payee.transfer_acct != null,
        },
        {
          name: 'favorite',
          text: payee.favorite ? t('Unfavorite') : t('Favorite'),
          onClick: () =>
            selectedIds.forEach(id =>
              onUpdate(id, 'favorite', !payee.favorite),
            ),
          hidden: payee.transfer_acct != null,
        },
        {
          name: 'view-rules',
          text: t('View rules'),
          onClick: () => onViewRules(id),
          hidden: !ruleCount,
        },
        {
          name: 'create-rule',
          text: t('Create rule'),
          onClick: () => onCreateRule(id),
          hidden: selectedIds.length !== 1,
        },
        {
          name: 'learn',
          text: payee.learn_categories
            ? t('Disable learning')
            : t('Enable learning'),
          onClick: () =>
            selectedIds.forEach(id =>
              onUpdate(id, 'learn_categories', !payee.learn_categories),
            ),
          hidden: !isLearnCategoriesEnabled,
        },
      ],
    });

    return (
      <Row
        ref={triggerRef}
        style={{
          alignItems: 'stretch',
          ...style,
          backgroundColor: selected
            ? theme.tableRowBackgroundHighlight
            : backgroundFocus
              ? theme.tableRowBackgroundHover
              : undefined,
        }}
        height={PAYEE_ROW_HEIGHT}
        data-focus-key={payee.id}
        onMouseEnter={() => onHover && onHover(payee.id)}
      >
        <SelectCell
          exposed={
            payee.transfer_acct == null && (hovered || selected || editing)
          }
          focused={focusedField === 'select'}
          selected={selected}
          style={{ width: 30, border: 0 }}
          onSelect={e => {
            if (payee.transfer_acct != null) {
              return;
            }
            dispatchSelected({
              type: 'select',
              id: payee.id,
              isRangeSelect: e.shiftKey,
            });
          }}
        />
        <Cell plain width={52} style={{ border: 0 }}>
          <IconTile look={look} size={34} />
        </Cell>
        <InputCell
          value={(payee.transfer_acct ? t('Transfer: ') : '') + payee.name}
          valueStyle={
            (!selected &&
              payee.transfer_acct && { color: theme.pageTextSubdued }) ||
            (!selected && !payee.transfer_acct && { color: theme.tableText }) ||
            (selected && { color: theme.tableTextSelected })
          }
          exposed={focusedField === 'name'}
          width="flex"
          style={{ border: 0, fontSize: 15 }}
          onUpdate={value =>
            !payee.transfer_acct && onUpdate(id, 'name', value)
          }
          onExpose={() => onEdit(id, 'name')}
          inputProps={{ readOnly: !!payee.transfer_acct }}
        />
        {(payee.favorite ||
          (isLearnCategoriesEnabled && !payee.learn_categories)) && (
          <Cell
            plain
            width="auto"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              border: 0,
            }}
          >
            {payee.favorite && <SvgBookmark style={{ width: 12 }} />}
            {isLearnCategoriesEnabled && !payee.learn_categories && (
              <Tooltip content={t('Category learning disabled')}>
                <SvgLightBulb style={{ color: theme.warningText, width: 12 }} />
              </Tooltip>
            )}
          </Cell>
        )}
        <RuleButton
          ruleCount={ruleCount}
          isShown={hovered}
          focused={focusedField === 'rule-count'}
          onEdit={() => onEdit(id, 'rule-count')}
          onClick={() =>
            ruleCount > 0 ? onViewRules(payee.id) : onCreateRule(payee.id)
          }
        />
      </Row>
    );
  },
);

PayeeTableRow.displayName = 'PayeeTableRow';
