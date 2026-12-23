import React from 'react';
import type { CSSProperties } from 'react';
import { mergeProps } from 'react-aria';
import type { ListBoxItemRenderProps } from 'react-aria-components';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import {
  SvgArrowsSynchronize,
  SvgCalendar3,
  SvgCheckCircle1,
  SvgLockClosed,
} from '@actual-app/components/icons/v2';
import { styles } from '@actual-app/components/styles';
import { TextOneLine } from '@actual-app/components/text-one-line';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { isPreviewId } from '@actual-app/core/shared/transactions';
import type { IntegerAmount } from '@actual-app/core/shared/util';
import type { TransactionEntity } from '@actual-app/core/types/models';
import {
  PressResponder,
  useLongPress,
  usePress,
} from '@react-aria/interactions';

import { makeAmountFullStyle } from '#components/budget/util';
import { FinancialText } from '#components/FinancialText';
import { PrivacyFilter } from '#components/PrivacyFilter';
import { useAccount } from '#hooks/useAccount';
import { useCachedSchedules } from '#hooks/useCachedSchedules';
import { useCategories } from '#hooks/useCategories';
import { useDisplayPayee } from '#hooks/useDisplayPayee';
import { usePayee } from '#hooks/usePayee';
import { formatMoney } from '#insights/format';
import { readStatementNote } from '#insights/statementNote';
import { NotesTagFormatter } from '#notes/NotesTagFormatter';
import { useSelector } from '#redux';

import { lookupName, Status } from './TransactionEdit';
import { TransactionTile } from './TransactionTile';

export const ROW_HEIGHT = 64;

const getTextStyle = ({
  isPreview,
}: {
  isPreview: boolean;
}): CSSProperties => ({
  ...styles.text,
  fontSize: 15,
  ...(isPreview ? { color: theme.pageTextLight } : {}),
});

const getScheduleIconStyle = ({ isPreview }: { isPreview: boolean }) => ({
  width: 12,
  height: 12,
  marginRight: 5,
  color: isPreview ? theme.pageTextLight : theme.menuItemText,
});

type TransactionListItemProps = ListBoxItemRenderProps & {
  transaction?: TransactionEntity;
  showRunningBalance?: boolean;
  runningBalance?: IntegerAmount;
  /** In a list of several accounts: whose line this is. */
  showAccount?: boolean;
  /** Off in a list of one category, where every line would say the same. */
  showCategory?: boolean;
  isReconciling?: boolean;
  onPress: (transaction: TransactionEntity) => void;
  onLongPress: (transaction: TransactionEntity) => void;
  onToggleCleared?: (transaction: TransactionEntity) => void;
};

export function TransactionListItem({
  showRunningBalance,
  runningBalance,
  showAccount = false,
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
  const { schedules = [] } = useCachedSchedules();

  const newTransactions = useSelector(
    state => state.transactions.newTransactions,
  );

  const { longPressProps } = useLongPress({
    accessibilityDescription: 'Long press to select multiple transactions',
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
    schedule: scheduleId,
  } = transaction;

  const schedule = scheduleId
    ? schedules.find(s => s.id === scheduleId)
    : undefined;
  const { text: ownNote, installment } = readStatementNote({
    notes,
    names: [displayPayee, transaction.imported_payee],
    isImported: Boolean(transaction.imported_id),
  });
  const displayedNotes = isPreview ? notes || schedule?.name : ownNote;

  const previewStatus = forceUpcoming ? 'upcoming' : categoryId;

  const isAdded = newTransactions.includes(id);
  const categoryName = lookupName(categories, categoryId);
  const specialCategory = account?.offbudget
    ? t('Off budget')
    : transferAccount && !transferAccount.offbudget
      ? t('Transfer')
      : isParent
        ? t('Split')
        : null;

  const prettyCategory = specialCategory || categoryName;
  const textStyle = getTextStyle({ isPreview });
  const isOwnTransfer = Boolean(transferAccount && !transferAccount.offbudget);
  const kind = isPreview
    ? 'upcoming'
    : isParent
      ? 'split'
      : isOwnTransfer
        ? amount > 0
          ? 'received'
          : 'sent'
        : 'entry';
  // The tick is the reader's own: in an account the bank feeds, the bank says
  // what is settled. There, only what the bank has yet to show is worth a word.
  const isBankFed = Boolean(account?.account_sync_source);
  const isAwaitingBank =
    isBankFed && !isCleared && !isReconciled && !transaction.imported_id;
  const details = [
    showCategory && (prettyCategory || t('Uncategorized')),
    installment && t('parcela {{number}} de {{total}}', installment),
    isAwaitingBank && t('aguardando o banco'),
    showAccount && account?.name,
  ].filter(Boolean);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'stretch',
        width: '100%',
        height: ROW_HEIGHT,
        overflow: 'hidden',
        ...(itemProps.isSelected
          ? {
              borderWidth: '0 0 0 4px',
              borderColor: theme.mobileTransactionSelected,
              borderStyle: 'solid',
            }
          : {
              borderWidth: '0 0 1px 0',
              borderColor: theme.tableBorder,
              borderStyle: 'solid',
            }),
        ...(isPreview
          ? {
              backgroundColor: theme.tableRowHeaderBackground,
            }
          : {
              backgroundColor: theme.tableBackground,
            }),
      }}
    >
      <PressResponder {...mergeProps(pressProps, longPressProps)}>
        <Button
          {...itemProps}
          style={{
            userSelect: 'none',
            height: '100%',
            flex: 1,
            borderRadius: 0,
            borderWidth: 0,
            ...(isReconciling && { paddingRight: 0 }),
            ...(isPreview
              ? {
                  backgroundColor: theme.tableRowHeaderBackground,
                }
              : {
                  backgroundColor: theme.tableBackground,
                }),
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              flex: 1,
              minWidth: 0,
              alignItems: 'center',
              gap: 12,
              padding: isReconciling ? '0 0 0 6px' : '0 6px',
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
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <ScheduleIcon transaction={transaction} />
                <TextOneLine
                  style={{
                    ...textStyle,
                    fontWeight: isAdded ? '700' : '500',
                    ...(!displayPayee && !isPreview
                      ? { color: theme.pageTextLight }
                      : {}),
                  }}
                >
                  {displayPayee || t('(No payee)')}
                </TextOneLine>
              </View>
              {isPreview ? (
                <Status status={previewStatus} isSplit={isParent || isChild} />
              ) : (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginTop: 3,
                  }}
                >
                  {!isReconciling &&
                    (isReconciled || !isBankFed) &&
                    (isReconciled ? (
                      <SvgLockClosed
                        style={{
                          width: 11,
                          height: 11,
                          color: theme.noticeTextLight,
                          marginRight: 5,
                        }}
                      />
                    ) : (
                      <SvgCheckCircle1
                        style={{
                          width: 11,
                          height: 11,
                          color: isCleared
                            ? theme.noticeTextLight
                            : theme.pageTextSubdued,
                          marginRight: 5,
                        }}
                      />
                    ))}
                  <TextOneLine
                    style={{
                      fontSize: 12.5,
                      fontWeight: '400',
                      color:
                        showCategory && !prettyCategory
                          ? theme.menuItemTextSelected
                          : theme.pageTextLight,
                      textAlign: 'left',
                    }}
                  >
                    {details.join(' · ')}
                  </TextOneLine>
                </View>
              )}
              {displayedNotes && (
                <TextOneLine
                  style={{
                    fontSize: 12,
                    marginTop: 2,
                    fontWeight: '400',
                    color: theme.pageTextSubdued,
                    textAlign: 'left',
                  }}
                >
                  <NotesTagFormatter notes={displayedNotes} />
                </TextOneLine>
              )}
            </View>
            <View
              style={{
                flexShrink: 0,
                justifyContent: 'center',
                alignItems: 'flex-end',
              }}
            >
              <FinancialText
                style={{
                  ...textStyle,
                  fontWeight: '600',
                  whiteSpace: 'nowrap',
                  // Green is money that came in, which one's own money moving
                  // from one account to another is not.
                  color:
                    isPreview || isOwnTransfer
                      ? theme.pageTextLight
                      : amount > 0
                        ? theme.numberPositive
                        : theme.tableText,
                }}
              >
                <PrivacyFilter>
                  {`${amount > 0 ? '+' : ''}${formatMoney(amount)}`}
                </PrivacyFilter>
              </FinancialText>
              {showRunningBalance && runningBalance !== undefined && (
                <FinancialText
                  style={{
                    marginTop: 3,
                    fontSize: 12,
                    fontWeight: '400',
                    ...makeAmountFullStyle(runningBalance, {
                      positiveColor: theme.pageTextSubdued,
                      negativeColor: theme.numberNegative,
                      zeroColor: theme.pageTextSubdued,
                    }),
                  }}
                >
                  <PrivacyFilter>{formatMoney(runningBalance)}</PrivacyFilter>
                </FinancialText>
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
              width: 32,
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
              width: 32,
              height: '100%',
              flexShrink: 0,
              borderRadius: 0,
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
      style={{
        width: 13,
        height: 13,
        color: theme.noticeTextLight,
      }}
    />
  ) : (
    <SvgCheckCircle1
      style={{
        width: 13,
        height: 13,
        color: isCleared ? theme.noticeTextLight : theme.pageTextSubdued,
      }}
    />
  );
}

/** Marks a line that answers a schedule, or is one still to come. */
function ScheduleIcon({ transaction }: { transaction: TransactionEntity }) {
  const { id, schedule: scheduleId } = transaction;
  const { isLoading: isSchedulesLoading, schedules = [] } =
    useCachedSchedules();
  const isPreview = isPreviewId(id);
  const schedule = schedules.find(s => s.id === scheduleId);

  if (isSchedulesLoading || !schedule) {
    return null;
  }

  const isRecurring =
    schedule._date &&
    typeof schedule._date === 'object' &&
    !!schedule._date.frequency;
  const style = getScheduleIconStyle({ isPreview });
  return isRecurring ? (
    <SvgArrowsSynchronize style={style} />
  ) : (
    <SvgCalendar3 style={style} />
  );
}
