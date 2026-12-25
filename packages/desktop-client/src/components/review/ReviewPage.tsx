import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import type { AutopilotQuestion } from '@actual-app/core/shared/autopilot/types';

import { Amount } from '#components/kit/Amount';
import { Card, CardNote } from '#components/kit/Card';
import { CategoryTile } from '#components/kit/IconTile';
import { KitButton } from '#components/kit/KitButton';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { LineIcon } from '#components/kit/LineIcon';
import { useAccounts } from '#hooks/useAccounts';
import { formatDay } from '#insights/format';
import { sortQuestions } from '#insights/questions';
import { useAutopilot, useLedger } from '#insights/useInsights';

import { AutopilotLog } from './AutopilotLog';
import { PixPeople } from './PixPeople';
import { useCategoryPicker } from './useCategoryPicker';

/**
 * Revisar: the one screen that ever asks for anything.
 *
 * The autopilot files everything it recognizes. What it could not tell leads
 * the page; what it only guessed is filed already, and listed under it to be
 * confirmed with one tap or changed with two. An answer covers every entry of
 * that place, past and future, so the lists only get shorter.
 */
export function ReviewPage() {
  const { t } = useTranslation();
  const { status, isLoading, refresh } = useAutopilot();
  const ledger = useLedger();
  const { data: accounts = [] } = useAccounts();
  const pickCategory = useCategoryPicker();

  async function answer(question: AutopilotQuestion, category: string) {
    await send('autopilot-answer', {
      key: question.key,
      isPlace: question.name !== null,
      category,
      transactionIds: question.transactionIds,
    });
    refresh();
  }

  const { open, guessed } = sortQuestions(status?.questions);
  const row = (question: AutopilotQuestion) => (
    <QuestionRow
      key={`${question.key}-${question.total < 0 ? 'out' : 'in'}`}
      question={question}
      accountName={accounts.find(({ id }) => id === question.account)?.name}
      categoryName={
        question.suggestion
          ? ledger.categories.nameOf(question.suggestion)
          : null
      }
      onConfirm={category => void answer(question, category)}
      onChange={() =>
        pickCategory(
          question.name ?? t('O que foi?'),
          category => void answer(question, category),
        )
      }
    />
  );

  return (
    <KitPage
      title={t('Revisar')}
      place="entries"
      head={
        status && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {open.length === 0 ? (
              <LineIcon name="check" size={36} weight={3} />
            ) : (
              <Text style={{ fontSize: 44, fontWeight: 740, lineHeight: 1.05 }}>
                {open.length}
              </Text>
            )}
            <Text
              style={{ fontSize: 24, fontWeight: 650, letterSpacing: -0.4 }}
            >
              {open.length === 0
                ? t('Tudo em dia')
                : t('para você dizer o que é')}
            </Text>
          </View>
        )
      }
    >
      {!isLoading && status && (
        <KitColumns
          left={
            <>
              {open.length > 0 && (
                <Card>
                  {open.map(row)}
                  <CardNote>
                    <Trans>A resposta vale também para os próximos.</Trans>
                  </CardNote>
                </Card>
              )}
              {guessed.length > 0 && (
                <Card title={t('Já arquivei assim. Acertei?')}>
                  {guessed.map(row)}
                </Card>
              )}
              <PixPeople ledger={ledger} onAnswered={refresh} />
            </>
          }
          right={
            <AutopilotLog status={status} ledger={ledger} onUndone={refresh} />
          }
        />
      )}
    </KitPage>
  );
}

function QuestionRow({
  question,
  accountName,
  categoryName,
  onConfirm,
  onChange,
}: {
  question: AutopilotQuestion;
  accountName: string | undefined;
  categoryName: string | null;
  onConfirm: (category: string) => void;
  onChange: () => void;
}) {
  const { t } = useTranslation();
  const [isSent, setIsSent] = useState(false);
  const { suggestion, count, name } = question;

  return (
    <View
      style={{
        flexShrink: 0,
        gap: 12,
        padding: '10px 4px 16px',
        opacity: isSent ? 0.45 : 1,
        transition: 'opacity .15s ease',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <CategoryTile id={suggestion} name={categoryName} />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Text
            style={{
              fontSize: 16.5,
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {name ?? t('O banco não disse o nome')}
          </Text>
          <Text style={{ fontSize: 13.5, color: 'var(--dfl-text-2)' }}>
            {[
              formatDay(question.lastDate),
              count > 1 ? t('{{times}} vezes', { times: count }) : null,
              // Without a name, where it was paid from is half of the answer.
              name === null ? accountName : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        <Amount
          value={Math.abs(question.total)}
          isBare
          tone={question.total > 0 ? 'good' : 'plain'}
          style={{ fontSize: 17, fontWeight: 650, letterSpacing: -0.2 }}
        />
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
          paddingLeft: 64,
        }}
      >
        {suggestion && categoryName ? (
          <>
            <KitButton
              look="solid"
              isDisabled={isSent}
              onPress={() => {
                setIsSent(true);
                onConfirm(suggestion);
              }}
            >
              <LineIcon name="check" size={17} weight={3} />
              {categoryName}
            </KitButton>
            <KitButton aria-label={t('É outra coisa')} onPress={onChange}>
              <Trans>Outra</Trans>
            </KitButton>
          </>
        ) : (
          <KitButton look="solid" onPress={onChange}>
            <Trans>Escolher</Trans>
          </KitButton>
        )}
      </View>
    </View>
  );
}
