import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { SvgCheckmark } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import type { AutopilotQuestion } from '@actual-app/core/shared/autopilot/types';

import { Amount } from '#components/kit/Amount';
import { Card, CardNote } from '#components/kit/Card';
import { CategoryTile } from '#components/kit/IconTile';
import { KitButton } from '#components/kit/KitButton';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { MobileBackButton } from '#components/mobile/MobileBackButton';
import { FreshnessLine } from '#components/today/FreshnessLine';
import { useAccounts } from '#hooks/useAccounts';
import { formatDay } from '#insights/format';
import { useAutopilot, useLedger, useWallet } from '#insights/useInsights';

import { AutopilotLog } from './AutopilotLog';
import { PixPeople } from './PixPeople';
import { useCategoryPicker } from './useCategoryPicker';

/**
 * Revisar: the one screen that ever asks for anything.
 *
 * The autopilot files everything it recognizes; what it only guessed is
 * already filed too, and listed here to be confirmed with one tap or changed
 * with two. An answer covers every entry of that place, past and future, so
 * the list only gets shorter. Leaving it alone is fine.
 */
export function ReviewPage() {
  const { t } = useTranslation();
  const { status, isLoading, refresh } = useAutopilot();
  const ledger = useLedger();
  const { freshness } = useWallet();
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

  const questions = status?.questions ?? [];
  return (
    <KitPage
      title={t('Revisar')}
      subtitle={t('O que eu fiz sozinho e o que eu não tenho certeza')}
      leading={<MobileBackButton />}
    >
      {!isLoading && status && (
        <KitColumns
          left={
            <>
              <Card
                title={
                  questions.length > 0
                    ? t('Confirme quando puder')
                    : t('Nada para confirmar')
                }
              >
                <CardNote style={{ paddingBottom: questions.length ? 12 : 16 }}>
                  {questions.length > 0 ? (
                    <Trans>
                      Toque para confirmar ou trocar. A resposta vale para todos
                      os lançamentos do mesmo lugar, inclusive os próximos.
                    </Trans>
                  ) : (
                    <Trans>
                      Está tudo classificado. Quando eu ficar em dúvida,
                      pergunto aqui.
                    </Trans>
                  )}
                </CardNote>
                {questions.map(question => (
                  <QuestionRow
                    key={`${question.key}-${question.total < 0 ? 'out' : 'in'}`}
                    question={question}
                    accountName={
                      accounts.find(({ id }) => id === question.account)?.name
                    }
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
                ))}
              </Card>
              <PixPeople ledger={ledger} onAnswered={refresh} />
            </>
          }
          right={
            <AutopilotLog
              status={status}
              ledger={ledger}
              onUndone={refresh}
              footer={<FreshnessLine freshness={freshness} />}
            />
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
  /** Where it was paid from, which is half of remembering what it was. */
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
        gap: 11,
        padding: '13px 16px 14px',
        borderTop: '1px solid var(--dfl-line)',
        opacity: isSent ? 0.45 : 1,
        transition: 'opacity .15s ease',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <CategoryTile id={suggestion} name={categoryName} />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {name ?? t('O banco não disse o nome')}
          </Text>
          <Text style={{ fontSize: 12.5, color: 'var(--dfl-text-2)' }}>
            {[
              count === 1
                ? formatDay(question.lastDate)
                : t('{{count}} vezes, a última em {{day}}', {
                    count,
                    day: formatDay(question.lastDate),
                  }),
              accountName,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        <Amount
          value={Math.abs(question.total)}
          tone={question.total > 0 ? 'good' : 'plain'}
          style={{ fontSize: 15, fontWeight: 600 }}
        />
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
          paddingLeft: 50,
        }}
      >
        {suggestion && categoryName ? (
          <>
            <KitButton
              look="solid"
              size="small"
              isDisabled={isSent}
              onPress={() => {
                setIsSent(true);
                onConfirm(suggestion);
              }}
            >
              <SvgCheckmark width={12} height={12} />
              {categoryName}
            </KitButton>
            <KitButton size="small" onPress={onChange}>
              <Trans>É outra coisa</Trans>
            </KitButton>
          </>
        ) : (
          <KitButton look="solid" size="small" onPress={onChange}>
            <Trans>Escolher categoria</Trans>
          </KitButton>
        )}
      </View>
    </View>
  );
}
