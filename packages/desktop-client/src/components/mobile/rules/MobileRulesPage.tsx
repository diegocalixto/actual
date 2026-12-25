import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { listen, send } from '@actual-app/core/platform/client/connection';
import * as undo from '@actual-app/core/platform/client/undo';
import type { RuleEntity } from '@actual-app/core/types/models';

import { IconButton } from '#components/kit/PlaceHead';
import { ToolPage } from '#components/tools/ToolPage';
import { useNavigate } from '#hooks/useNavigate';
import { useRuleReadings } from '#hooks/useRuleReadings';
import { useUndo } from '#hooks/useUndo';
import { useUrlParam } from '#hooks/useUrlParam';
import { addNotification } from '#notifications/notificationsSlice';
import { useDispatch } from '#redux';
import { isScheduleRule } from '#util/readRule';

import { RulesList } from './RulesList';

export function MobileRulesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showUndoNotification } = useUndo();
  const [visibleRulesParam] = useUrlParam('visible-rules');
  const [allRules, setAllRules] = useState<RuleEntity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('');

  const isChosen = visibleRulesParam && visibleRulesParam.trim() !== '';
  const chosen = visibleRulesParam?.split(',').map(id => id.trim()) ?? [];
  const readings = useRuleReadings(
    isChosen
      ? allRules.filter(({ id }) => chosen.includes(id))
      : allRules.filter(rule => !isScheduleRule(rule)),
    filter,
  );

  const loadRules = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await send('rules-get');
      const rules = result || [];
      setAllRules(rules);
    } catch (error) {
      console.error('Failed to load rules:', error);
      setAllRules([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  // Listen for undo events to refresh rules list
  useEffect(() => {
    const onUndo = () => {
      void loadRules();
    };

    const lastUndoEvent = undo.getUndoState('undoEvent');
    if (lastUndoEvent) {
      onUndo();
    }

    return listen('undo-event', onUndo);
  }, [loadRules]);

  const handleRulePress = useCallback(
    (rule: RuleEntity) => {
      void navigate(`/rules/${rule.id}`);
    },
    [navigate],
  );

  const handleRuleDelete = useCallback(
    async (rule: RuleEntity) => {
      try {
        const { someDeletionsFailed } = await send('rule-delete-all', [
          rule.id,
        ]);

        if (someDeletionsFailed) {
          dispatch(
            addNotification({
              notification: {
                type: 'warning',
                message: t(
                  'This rule could not be deleted because it is linked to a schedule.',
                ),
              },
            }),
          );
        } else {
          showUndoNotification({
            message: t('Rule deleted successfully'),
          });
        }

        // Refresh the rules list
        await loadRules();
      } catch (error) {
        console.error('Failed to delete rule:', error);
        dispatch(
          addNotification({
            notification: {
              type: 'error',
              message: t('Failed to delete rule. Please try again.'),
            },
          }),
        );
      }
    },
    [dispatch, showUndoNotification, t, loadRules],
  );

  return (
    <ToolPage
      title={t('Rules')}
      search={{
        label: t('Filter rules…'),
        value: filter,
        onSearch: setFilter,
      }}
      actions={
        <IconButton
          icon="plus"
          label={t('Add new rule')}
          onPress={() => void navigate('/rules/new')}
        />
      }
    >
      <RulesList
        rules={readings}
        isLoading={isLoading}
        onRulePress={handleRulePress}
        onRuleDelete={handleRuleDelete}
      />
    </ToolPage>
  );
}
