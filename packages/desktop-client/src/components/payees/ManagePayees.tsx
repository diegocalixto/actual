import { useCallback, useMemo, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgExpandArrow } from '@actual-app/components/icons/v0';
import { Popover } from '@actual-app/components/popover';
import { View } from '@actual-app/components/view';
import { memoizeOne } from '@actual-app/core/shared/memoize';
import { getNormalisedString } from '@actual-app/core/shared/normalisation';
import { groupById } from '@actual-app/core/shared/util';
import type { Diff } from '@actual-app/core/shared/util';
import type { PayeeEntity } from '@actual-app/core/types/models';

import { EmptyList } from '#components/tools/ToolList';
import { ToolMenu } from '#components/tools/ToolMenu';
import { ToolPage } from '#components/tools/ToolPage';
import { SelectedProvider, useSelected } from '#hooks/useSelected';
import { pushModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';

import { PayeeMenu } from './PayeeMenu';
import { PayeeTable } from './PayeeTable';

const getPayeesById = memoizeOne((payees: PayeeEntity[]) => groupById(payees));

type ManagePayeesProps = {
  payees: PayeeEntity[];
  ruleCounts: ComponentProps<typeof PayeeTable>['ruleCounts'];
  orphanedPayees: Array<Pick<PayeeEntity, 'id'>>;
  initialSelectedIds: string[];
  onBatchChange: (diff: Diff<PayeeEntity>) => void;
  onViewRules: ComponentProps<typeof PayeeTable>['onViewRules'];
  onCreateRule: ComponentProps<typeof PayeeTable>['onCreateRule'];
  onMerge: (ids: string[]) => Promise<void>;
};

export const ManagePayees = ({
  payees,
  ruleCounts,
  orphanedPayees,
  initialSelectedIds,
  onBatchChange,
  onViewRules,
  onCreateRule,
  ...props
}: ManagePayeesProps) => {
  const [filter, setFilter] = useState('');
  const table = useRef(null);
  const triggerRef = useRef(null);
  const [orphanedOnly, setOrphanedOnly] = useState(false);
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const filteredPayees = useMemo(() => {
    const wanted = getNormalisedString(filter);
    const unused = new Set(orphanedPayees.map(({ id }) => id));
    // The other side of a transfer is an account, and is looked after as one.
    return payees.filter(
      ({ id, name, transfer_acct: account }) =>
        !account &&
        (!orphanedOnly || unused.has(id)) &&
        getNormalisedString(name).includes(wanted),
    );
  }, [payees, filter, orphanedOnly, orphanedPayees]);

  const selected = useSelected('payees', filteredPayees, initialSelectedIds);

  const onUpdate = useCallback(
    <T extends 'name' | 'favorite' | 'learn_categories'>(
      id: PayeeEntity['id'],
      name: T,
      value: PayeeEntity[T],
    ) => {
      const payee = payees.find(p => p.id === id);
      if (payee && payee[name] !== value) {
        onBatchChange({
          updated: [{ id, [name]: value }],
          added: [],
          deleted: [],
        });
      }
    },
    [payees, onBatchChange],
  );

  const getSelectableIds = () =>
    Promise.resolve(filteredPayees.map(({ id }) => id));

  function onDelete(ids?: { id: string }[]) {
    onBatchChange({
      deleted: ids ?? [...selected.items].map(id => ({ id })),
      updated: [],
      added: [],
    });
    if (!ids) selected.dispatch({ type: 'select-none' });
  }

  function onFavorite() {
    const allFavorited = [...selected.items]
      .map(id => payeesById[id].favorite)
      .every(f => f);
    if (allFavorited) {
      onBatchChange({
        updated: [...selected.items].map(id => ({ id, favorite: false })),
        added: [],
        deleted: [],
      });
    } else {
      onBatchChange({
        updated: [...selected.items].map(id => ({ id, favorite: true })),
        added: [],
        deleted: [],
      });
    }
    selected.dispatch({ type: 'select-none' });
  }

  function onLearn() {
    const allLearnCategories = [...selected.items]
      .map(id => payeesById[id].learn_categories)
      .every(f => f);
    if (allLearnCategories) {
      onBatchChange({
        updated: [...selected.items].map(id => ({
          id,
          learn_categories: false,
        })),
        added: [],
        deleted: [],
      });
    } else {
      onBatchChange({
        updated: [...selected.items].map(id => ({
          id,
          learn_categories: true,
        })),
        added: [],
        deleted: [],
      });
    }
    selected.dispatch({ type: 'select-none' });
  }

  async function onMerge() {
    const ids = [...selected.items];
    if (ids.length < 2) return;

    const targetPayeeId = ids[0];

    dispatch(
      pushModal({
        modal: {
          name: 'confirm-payees-merge',
          options: {
            payeeIds: ids.filter(id => id !== targetPayeeId),
            targetPayeeId,
            onConfirm: async () => {
              await props.onMerge(ids);
              selected.dispatch({ type: 'select-none' });
            },
          },
        },
      }),
    );
  }

  const payeesById = getPayeesById(payees);

  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <ToolPage
      title={t('Payees')}
      search={{
        label: t('Filter payees…'),
        value: filter,
        onSearch: setFilter,
      }}
      actions={
        <ToolMenu
          items={[
            ...(orphanedOnly || orphanedPayees.length > 0
              ? [
                  {
                    name: 'unused',
                    text: orphanedOnly
                      ? t('Show all payees')
                      : t('Show {{count}} unused payees', {
                          count: orphanedPayees.length,
                        }),
                    onPress: () => setOrphanedOnly(!orphanedOnly),
                  },
                ]
              : []),
            {
              name: 'learning',
              text: t('Category learning settings'),
              onPress: () =>
                dispatch(
                  pushModal({ modal: { name: 'payee-category-learning' } }),
                ),
            },
          ]}
        />
      }
    >
      <SelectedProvider instance={selected} fetchAllIds={getSelectableIds}>
        {selected.items.size > 0 && (
          <View
            style={{ flexShrink: 0, alignItems: 'flex-start', padding: 10 }}
          >
            <Button ref={triggerRef} onPress={() => setMenuOpen(true)}>
              {t('{{count}} payees', { count: selected.items.size })}
              <SvgExpandArrow width={8} height={8} style={{ marginLeft: 6 }} />
            </Button>
            <Popover
              triggerRef={triggerRef}
              isOpen={menuOpen}
              placement="bottom start"
              style={{ width: 250 }}
              onOpenChange={() => setMenuOpen(false)}
            >
              <PayeeMenu
                payeesById={payeesById}
                selectedPayees={selected.items}
                onClose={() => setMenuOpen(false)}
                onDelete={onDelete}
                onMerge={onMerge}
                onFavorite={onFavorite}
                onLearn={onLearn}
              />
            </Popover>
          </View>
        )}
        {filteredPayees.length === 0 ? (
          <EmptyList isLoading={false}>
            <Trans>No payees</Trans>
          </EmptyList>
        ) : (
          <View style={{ flex: 1, minHeight: 0, paddingTop: 10 }}>
            <PayeeTable
              ref={table}
              payees={filteredPayees}
              ruleCounts={ruleCounts}
              onUpdate={onUpdate}
              onViewRules={onViewRules}
              onCreateRule={onCreateRule}
              onDelete={ids => onDelete(ids.map(id => ({ id })))}
            />
          </View>
        )}
      </SelectedProvider>
    </ToolPage>
  );
};
