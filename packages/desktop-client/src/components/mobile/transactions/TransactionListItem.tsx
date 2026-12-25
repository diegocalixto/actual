import React from 'react';
import { mergeProps } from 'react-aria';
import type { ListBoxItemRenderProps } from 'react-aria-components';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import {
  SvgCheckCircle1,
  SvgLockClosed,
} from '@actual-app/components/icons/v2';
import { Text } from '@actual-app/components/text';
import { TextOneLine } from '@actual-app/components/text-one-line';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { isPreviewId } from '@actual-app/core/shared/transactions';
import type { IntegerAmount } from '@actual-app/core/shared/util';
import type { TransactionEntity } from '@actual-app/core/types/models';
import { css } from '@emotion/css';
import {
  PressResponder,
  useLongPress,
  usePress,
} from '@react-aria/interactions';

import { Amount } from '#components/kit/Amount';
import { useAccount } from '#hooks/useAccount';
import { useCategories } from '#hooks/useCategories';
import { useDisplayPayee } from '#hooks/useDisplayPayee';
import { usePayee } from '#hooks/usePayee';
import { readStatementNote } from '#insights/statementNote';
import { NotesTagFormatter } from '#notes/NotesTagFormatter';
import { useSelector } from '#redux';

import { lookupName } from './TransactionEdit';
import { TransactionTile } from './TransactionTile';

export const ROW_HEIGHT = 70;

type TransactionListItemProps = ListBoxItemRenderProps & {
  transaction?: TransactionEntity;
  showRunningBalance?: boolean;
  runningBalance?: IntegerAmount;
  /** Off in a list of one category, where every line would say the same. */
  showCategory?: boolean;
  isReconciling?: boolean;
  onPress: (transaction: TransactionEntity) => void;
  onLongPress: (transaction: TransactionEntity) => void;
  onToggleCleared?: (transaction: TransactionEntity) => void;
};

/**
 * One line of a register: what it was, in a drawing, whose it is and how much.
 * Everything else about it is on its own page; a second line appears only for
 * what the first cannot show — an installment, a note, a category missing.
 */
export function TransactionListItem({
  showRunningBalance,
  runningBalance,
  showCategory = true,
  isReconciling = false,
  onPress,
  onLongPress,
  onToggleCleared,
  transaction,
  ...itemProps
}: TransactionListItemProps) {
  const { t } = useTranslation();
  const { data: { list: categories } = { list: [] } } = useCategories();

  const { data: payee } = usePayee(transaction?.payee);
  const displayPayee = useDisplayPayee({ transaction });

  const account = useAccount(transaction?.account || '');
  const transferAccount = useAccount(payee?.transfer_acct || '');
  const isPreview = isPreviewId(transaction?.id || '');

  const newTransactions = useSelector(
    state => state.transactions.newTransactions,
  );

  const { longPressProps } = useLongPress({
    accessibilityDescription: t('Segure para escolher vários'),
    onLongPress: () => {
      if (isPreview) {
        return;
      }

      onLongPress(transaction!);
    },
  });

  const { pressProps } = usePress({
    onPress: () => {
      onPress(transaction!);
    },
  });

  if (!transaction) {
    return null;
  }

  const {
    id,
    amount,
    category: categoryId,
    cleared: isCleared,
    reconciled: isReconciled,
    is_parent: isParent,
    is_child: isChild,
    notes,
    forceUpcoming,
  } = transaction;

  const { text: ownNote, installment } = readStatementNote({
    notes,
    names: [displayPayee, transaction.imported_payee],
    isImported: Boolean(transaction.imported_id),
  });
  // What is only expected has its day over it and its name beside it.
  const note = isPreview ? null : ownNote;

  // Where a line is only expected, its category holds how it stands.
  const isMissed = isPreview && !forceUpcoming && categoryId === 'missed';
  const isAdded = newTransactions.includes(id);
  const categoryName = lookupName(categories, categoryId);
  const isOwnTransfer = Boolean(transferAccount && !transferAccount.offbudget);
  const kind = itemProps.isSelected
    ? 'selected'
    : isPreview
      ? 'upcoming'
      : isParent
        ? 'split'
        : isOwnTransfer
          ? 'transfer'
          : 'entry';
  const isUnfiled =
    showCategory && kind === 'entry' && !categoryName && !account?.offbudget;
  // Only what the bank has yet to show is worth a word: in an account it
  // feeds, the bank says what is settled.
  const isAwaitingBank =
    Boolean(account?.account_sync_source) &&
    !isCleared &&
    !isReconciled &&
    !transaction.imported_id;
  const details = [
    installment && t('{{number}} de {{total}}', installment),
    !isPreview && isAwaitingBank && t('aguardando o banco'),
  ].filter(Boolean);
  const hasDetails =
    isPreview || isUnfiled || details.length > 0 || Boolean(note);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'stretch',
        width: '100%',
        height: ROW_HEIGHT,
        padding: '0 10px',
        overflow: 'hidden',
      }}
    >
      <PressResponder {...mergeProps(pressProps, longPressProps)}>
        <Button
          {...itemProps}
          variant="bare"
          className={css({
            flex: 1,
            minWidth: 0,
            padding: '0 10px',
            border: 0,
            borderRadius: 18,
            userSelect: 'none',
            WebkitTapHighlightColor: 'transparent',
            color: 'var(--dfl-text)',
            backgroundColor: itemProps.isSelected
              ? 'var(--kit-accent-soft)'
              : 'transparent',
            '&[data-hovered]': { color: 'var(--dfl-text)' },
            '&[data-pressed]': {
              color: 'var(--dfl-text)',
              backgroundColor: 'rgba(150, 180, 215, 0.12)',
            },
          })}
        >
          <View
            style={{
              flexDirection: 'row',
              flex: 1,
              minWidth: 0,
              alignItems: 'center',
              gap: 14,
              opacity: isPreview ? 0.7 : 1,
            }}
          >
            <TransactionTile
              kind={kind}
              category={
                categoryId && categoryName
                  ? { id: categoryId, name: categoryName }
                  : null
              }
            />
            <View style={{ flex: 1, minWidth: 0, gap: 2, textAlign: 'left' }}>
              <TextOneLine
                style={{
                  fontSize: 16.5,
                  fontWeight: isAdded ? 750 : 600,
                  lineHeight: 1.3,
                  color: displayPayee ? undefined : 'var(--dfl-text-2)',
                }}
              >
                {displayPayee || t('(No payee)')}
              </TextOneLine>
              {hasDetails && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 7,
                    minWidth: 0,
                    fontSize: 13.5,
                    lineHeight: 1.35,
                    color: 'var(--dfl-text-2)',
                  }}
                >
                  {isPreview && (
                    <Text
                      style={{
                        color: isMissed ? 'var(--dfl-negative)' : undefined,
                      }}
                    >
                      {isMissed ? t('não apareceu') : t('previsto')}
                    </Text>
                  )}
                  {isUnfiled && (
                    <Text style={{ flexShrink: 0, color: 'var(--kit-warn)' }}>
                      {t('sem categoria')}
                    </Text>
                  )}
                  {details.length > 0 && (
                    <Text style={{ flexShrink: 0 }}>{details.join(' · ')}</Text>
                  )}
                  {note && (
                    <TextOneLine style={{ minWidth: 0 }}>
                      <NotesTagFormatter notes={note} />
                    </TextOneLine>
                  )}
                </View>
              )}
            </View>
            <View style={{ flexShrink: 0, alignItems: 'flex-end', gap: 2 }}>
              <Amount
                // Money out is what these lists are made of: only what came in
                // carries a sign.
                value={Math.abs(amount)}
                isBare
                isSigned={amount > 0}
                // Green is money that came in, which one's own money moving
                // from one account to another is not.
                tone={
                  isPreview || isOwnTransfer
                    ? 'soft'
                    : amount > 0
                      ? 'good'
                      : 'plain'
                }
                style={{ fontSize: 17, fontWeight: 650, letterSpacing: -0.2 }}
              />
              {showRunningBalance && runningBalance !== undefined && (
                <Amount
                  value={runningBalance}
                  isBare
                  tone={runningBalance < 0 ? 'bad' : 'soft'}
                  style={{ fontSize: 13 }}
                />
              )}
            </View>
          </View>
        </Button>
      </PressResponder>
      {isReconciling &&
        !isPreview &&
        (isChild ? (
          <View
            style={{
              width: 44,
              flexShrink: 0,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <ClearedStatusIcon
              isReconciled={isReconciled}
              isCleared={isCleared}
            />
          </View>
        ) : (
          <Button
            variant="bare"
            aria-label={
              isReconciled
                ? t('Unlock reconciled transaction')
                : isCleared
                  ? t('Unclear transaction')
                  : t('Clear transaction')
            }
            style={{
              width: 44,
              height: '100%',
              flexShrink: 0,
              borderRadius: 14,
            }}
            onPress={() => onToggleCleared?.(transaction)}
          >
            <ClearedStatusIcon
              isReconciled={isReconciled}
              isCleared={isCleared}
            />
          </Button>
        ))}
    </View>
  );
}

type ClearedStatusIconProps = {
  isReconciled?: boolean;
  isCleared?: boolean;
};

function ClearedStatusIcon({
  isReconciled,
  isCleared,
}: ClearedStatusIconProps) {
  return isReconciled ? (
    <SvgLockClosed
      style={{ width: 17, height: 17, color: theme.noticeTextLight }}
    />
  ) : (
    <SvgCheckCircle1
      style={{
        width: 17,
        height: 17,
        color: isCleared ? theme.noticeTextLight : theme.pageTextSubdued,
      }}
    />
  );
}
