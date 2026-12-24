// @ts-strict-ignore
import React, { useEffect, useEffectEvent, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import * as undo from '@actual-app/core/platform/client/undo';
import type { NewRuleEntity, RuleEntity } from '@actual-app/core/types/models';

import { useRuleReadings } from '#hooks/useRuleReadings';
import { SelectedProvider, useSelected } from '#hooks/useSelected';
import { pushModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';
import { isScheduleRule } from '#util/readRule';

import { InfiniteScrollWrapper } from './common/InfiniteScrollWrapper';
import { Search } from './common/Search';
import { HintedButton } from './kit/PlaceHead';
import { RuleRow } from './rules/RuleRow';
import { EmptyList } from './tools/ToolList';
import { ToolPage } from './tools/ToolPage';

type ManageRulesProps = {
  isModal: boolean;
  payeeId: string | null;
  setLoading?: Dispatch<SetStateAction<boolean>>;
};

export function ManageRules({
  isModal,
  payeeId,
  setLoading = () => {},
}: ManageRulesProps) {
  const { t } = useTranslation();

  const [allRules, setAllRules] = useState<RuleEntity[]>([]);
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('');
  const dispatch = useDispatch();

  const readings = useRuleReadings(
    // Those of schedules are looked after in Agendamentos.
    payeeId ? allRules : allRules.filter(rule => !isScheduleRule(rule)),
    filter,
  ).slice(0, 100 + page * 50);

  const selectedInst = useSelected(
    'manage-rules',
    readings.map(({ rule }) => rule),
    [],
  );
  const [hoveredRule, setHoveredRule] = useState(null);

  const onSearchChange = (value: string) => {
    setFilter(value);
    setPage(0);
  };

  async function loadRules() {
    setLoading(true);

    let loadedRules = null;
    if (payeeId) {
      loadedRules = await send('payees-get-rules', {
        id: payeeId,
      });
    } else {
      loadedRules = await send('rules-get');
    }

    setAllRules(loadedRules);
    return loadedRules;
  }

  const init = useEffectEvent(() => {
    async function loadData() {
      await loadRules();
      setLoading(false);
    }

    if (payeeId) {
      undo.setUndoState('openModal', { name: 'manage-rules', options: {} });
    }

    void loadData();

    return () => {
      undo.setUndoState('openModal', null);
    };
  });
  useEffect(() => {
    return init();
  }, []);

  function loadMore() {
    setPage(page => page + 1);
  }

  const onDeleteSelected = async () => {
    setLoading(true);

    const { someDeletionsFailed } = await send('rule-delete-all', [
      ...selectedInst.items,
    ]);

    if (someDeletionsFailed) {
      alert(
        t('Some rules were not deleted because they are linked to schedules.'),
      );
    }

    await loadRules();
    selectedInst.dispatch({ type: 'select-none' });
    setLoading(false);
  };

  async function onDeleteRule(id: string) {
    setLoading(true);
    await send('rule-delete', id);
    await loadRules();
    setLoading(false);
  }

  const onEditRule = rule => {
    dispatch(
      pushModal({
        modal: {
          name: 'edit-rule',
          options: {
            rule,
            onSave: async () => {
              await loadRules();
              setLoading(false);
            },
          },
        },
      }),
    );
  };

  function onCreateRule() {
    const rule: NewRuleEntity = {
      stage: null,
      conditionsOp: 'and',
      conditions: [
        {
          field: 'payee',
          op: 'is',
          value: payeeId || null,
          type: 'id',
        },
      ],
      actions: [
        {
          op: 'set',
          field: 'category',
          value: null,
          type: 'id',
        },
      ],
    };

    dispatch(
      pushModal({
        modal: {
          name: 'edit-rule',
          options: {
            rule,
            onSave: async () => {
              await loadRules();
              setLoading(false);
            },
          },
        },
      }),
    );
  }

  const createButton = (
    <HintedButton
      icon="plus"
      label={t('Create new rule')}
      onPress={onCreateRule}
    />
  );
  const list = (
    <>
      {selectedInst.items.size > 0 && (
        <View style={{ flexShrink: 0, alignItems: 'flex-start', padding: 10 }}>
          <Button onPress={onDeleteSelected}>
            <Trans count={selectedInst.items.size}>
              Delete {{ count: selectedInst.items.size }} rules
            </Trans>
          </Button>
        </View>
      )}
      <InfiniteScrollWrapper loadMore={loadMore}>
        {readings.length === 0 ? (
          <EmptyList isLoading={false}>
            <Trans>No rules</Trans>
          </EmptyList>
        ) : (
          <View data-testid="table" style={{ padding: '10px 0 24px' }}>
            {readings.map(({ rule, reading }) => (
              <RuleRow
                key={rule.id}
                rule={rule}
                reading={reading}
                isHovered={hoveredRule === rule.id}
                isSelected={selectedInst.items.has(rule.id)}
                onHover={setHoveredRule}
                onEdit={onEditRule}
                onDelete={() => onDeleteRule(rule.id)}
              />
            ))}
          </View>
        )}
      </InfiniteScrollWrapper>
    </>
  );

  return (
    <SelectedProvider instance={selectedInst}>
      {isModal ? (
        <View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 6,
              padding: '0 13px 10px',
            }}
          >
            <Search
              placeholder={t('Buscar')}
              value={filter}
              onChange={onSearchChange}
            />
            {createButton}
          </View>
          {list}
        </View>
      ) : (
        <ToolPage
          title={t('Rules')}
          search={{
            label: t('Filter rules…'),
            value: filter,
            onSearch: onSearchChange,
          }}
          actions={createButton}
        >
          {list}
        </ToolPage>
      )}
    </SelectedProvider>
  );
}
