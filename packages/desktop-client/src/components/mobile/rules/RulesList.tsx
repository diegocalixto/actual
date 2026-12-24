import React from 'react';
import { GridList, ListLayout, Virtualizer } from 'react-aria-components';
import { Trans, useTranslation } from 'react-i18next';

import type { RuleEntity } from '@actual-app/core/types/models';

import { PAGE_FOOT } from '#components/appshell/shellTheme';
import { EmptyList } from '#components/tools/ToolList';
import type { ReadRule } from '#hooks/useRuleReadings';

import { RulesListItem } from './RulesListItem';

type RulesListProps = {
  rules: ReadRule[];
  isLoading: boolean;
  onRulePress: (rule: RuleEntity) => void;
  onRuleDelete: (rule: RuleEntity) => void;
};

export function RulesList({
  rules,
  isLoading,
  onRulePress,
  onRuleDelete,
}: RulesListProps) {
  const { t } = useTranslation();

  if (rules.length === 0) {
    return (
      <EmptyList isLoading={isLoading}>
        <Trans>Nenhuma regra</Trans>
      </EmptyList>
    );
  }

  return (
    // A rule can take two lines to say what it does.
    <Virtualizer layout={ListLayout} layoutOptions={{ estimatedRowHeight: 72 }}>
      <GridList
        aria-label={t('Rules')}
        aria-busy={isLoading || undefined}
        items={rules.map(item => ({ ...item, id: item.rule.id }))}
        style={{
          flex: 1,
          padding: `10px 0 ${PAGE_FOOT}`,
          overflow: 'auto',
        }}
      >
        {({ rule, reading }) => (
          <RulesListItem
            rule={rule}
            reading={reading}
            onAction={() => onRulePress(rule)}
            onDelete={() => onRuleDelete(rule)}
          />
        )}
      </GridList>
    </Virtualizer>
  );
}
