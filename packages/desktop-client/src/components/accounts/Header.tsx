import React, { useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Dialog, DialogTrigger } from 'react-aria-components';
import { useHotkeys } from 'react-hotkeys-hook';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { AnimatedLoading } from '@actual-app/components/icons/AnimatedLoading';
import { SvgPencil1 } from '@actual-app/components/icons/v2';
import { InitialFocus } from '@actual-app/components/initial-focus';
import { Input } from '@actual-app/components/input';
import { Menu } from '@actual-app/components/menu';
import { Popover } from '@actual-app/components/popover';
import { View } from '@actual-app/components/view';
import { tsToRelativeTime } from '@actual-app/core/shared/util';
import type {
  AccountEntity,
  RuleConditionEntity,
  TransactionEntity,
  TransactionFilterEntity,
} from '@actual-app/core/types/models';
import { css, cx } from '@emotion/css';
import { format as formatDate } from 'date-fns';

import { isAccountFailedSync } from '#accounts/syncStatus';
import { FilterButton } from '#components/filters/FiltersMenu';
import { FiltersStack } from '#components/filters/FiltersStack';
import type { SavedFilter } from '#components/filters/SavedFilterMenuButton';
import { Band } from '#components/kit/Band';
import { HeadSearch } from '#components/kit/HeadSearch';
import { KIT_CLASS } from '#components/kit/KitStyle';
import { HintedButton, IconButton } from '#components/kit/PlaceHead';
import { NotesButton } from '#components/NotesButton';
import { MissingChip } from '#components/review/MissingChip';
import { SelectedTransactionsButton } from '#components/transactions/SelectedTransactionsButton';
import { useDateFormat } from '#hooks/useDateFormat';
import { useLocale } from '#hooks/useLocale';
import { useLocalPref } from '#hooks/useLocalPref';
import { usePlace } from '#hooks/usePlace';
import { useSplitsExpanded } from '#hooks/useSplitsExpanded';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { useSyncServerStatus } from '#hooks/useSyncServerStatus';

import type { TableRef } from './Account';
import { Balances } from './Balance';
import { BalanceHistoryGraph } from './BalanceHistoryGraph';
import { ReconcileMenu, ReconcilingMessage } from './Reconcile';

type AccountHeaderProps = {
  tableRef: TableRef;
  isNameEditable: boolean;
  workingHard: boolean;
  accountName: string;
  accountId?: string;
  account?: AccountEntity;
  filterId?: SavedFilter;
  savedFilters: TransactionFilterEntity[];
  accountsSyncing: string[];
  accounts: AccountEntity[];
  transactions: TransactionEntity[];
  showExtraBalances: boolean;
  showReconciled: boolean;
  showEmptyMessage: boolean;
  balanceQuery: ComponentProps<typeof ReconcilingMessage>['balanceQuery'];
  reconcileAmount?: number | null;
  isFiltered: boolean;
  filteredAmount?: number | null;
  isSorted: boolean;
  search: string;
  filterConditions: RuleConditionEntity[];
  filterConditionsOp: 'and' | 'or';
  onSearch: (newSearch: string) => void;
  onAddTransaction: () => void;
  onShowTransactions: ComponentProps<
    typeof SelectedTransactionsButton
  >['onShow'];
  onDoneReconciling: ComponentProps<typeof ReconcilingMessage>['onDone'];
  onCreateReconciliationTransaction: ComponentProps<
    typeof ReconcilingMessage
  >['onCreateTransaction'];
  onToggleExtraBalances: ComponentProps<
    typeof Balances
  >['onToggleExtraBalances'];
  onSaveName: AccountNameFieldProps['onSaveName'];
  saveNameError: AccountNameFieldProps['saveNameError'];
  onSync: () => void;
  onImport: () => void;
  onMenuSelect: (
    item: Exclude<AccountMenuItem, 'toggle-splits' | 'import'>,
  ) => void;
  onReconcile: ComponentProps<typeof ReconcileMenu>['onReconcile'];
  onBatchEdit: ComponentProps<typeof SelectedTransactionsButton>['onEdit'];
  onRunRules: ComponentProps<typeof SelectedTransactionsButton>['onRunRules'];
  onBatchDelete: ComponentProps<typeof SelectedTransactionsButton>['onDelete'];
  onBatchDuplicate: ComponentProps<
    typeof SelectedTransactionsButton
  >['onDuplicate'];
  onBatchLinkSchedule: ComponentProps<
    typeof SelectedTransactionsButton
  >['onLinkSchedule'];
  onBatchUnlinkSchedule: ComponentProps<
    typeof SelectedTransactionsButton
  >['onUnlinkSchedule'];
  onApplyFilter: (filter: RuleConditionEntity) => void;
} & Pick<
  ComponentProps<typeof SelectedTransactionsButton>,
  | 'onCreateRule'
  | 'onScheduleAction'
  | 'onSetTransfer'
  | 'onMakeAsSplitTransaction'
  | 'onMakeAsNonSplitTransactions'
  | 'onMergeTransactions'
> &
  Pick<
    ComponentProps<typeof FiltersStack>,
    | 'onUpdateFilter'
    | 'onDeleteFilter'
    | 'onConditionsOpChange'
    | 'onClearFilters'
    | 'onReloadSavedFilter'
  >;

export function AccountHeader({
  tableRef,
  isNameEditable,
  workingHard,
  accountName,
  accountId,
  account,
  filterId,
  savedFilters,
  accountsSyncing,
  accounts,
  transactions,
  showExtraBalances,
  showReconciled,
  showEmptyMessage,
  balanceQuery,
  reconcileAmount,
  isFiltered,
  filteredAmount,
  isSorted,
  search,
  filterConditions,
  filterConditionsOp,
  onSearch,
  onAddTransaction,
  onShowTransactions,
  onDoneReconciling,
  onCreateReconciliationTransaction,
  onToggleExtraBalances,
  onSaveName,
  saveNameError,
  onSync,
  onImport,
  onMenuSelect,
  onReconcile,
  onBatchDelete,
  onBatchDuplicate,
  onBatchEdit,
  onBatchLinkSchedule,
  onBatchUnlinkSchedule,
  onCreateRule,
  onApplyFilter,
  onUpdateFilter,
  onClearFilters,
  onReloadSavedFilter,
  onConditionsOpChange,
  onDeleteFilter,
  onScheduleAction,
  onSetTransfer,
  onRunRules,
  onMakeAsSplitTransaction,
  onMakeAsNonSplitTransactions,
  onMergeTransactions,
}: AccountHeaderProps) {
  const { t } = useTranslation();
  const place = usePlace() ?? 'accounts';

  const [reconcileOpen, setReconcileOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const reconcileRef = useRef(null);
  const splitsExpanded = useSplitsExpanded();
  const syncServerStatus = useSyncServerStatus();
  const isUsingServer = syncServerStatus !== 'no-server';
  const isServerOffline = syncServerStatus === 'offline';
  const [_, setExpandSplitsPref] = useLocalPref('expand-splits');
  const [showNetWorthChartPref, _setShowNetWorthChartPref] = useSyncedPref(
    `show-account-${accountId}-net-worth-chart`,
  );
  const showNetWorthChart = showNetWorthChartPref === 'true';

  const dateFormat = useDateFormat() || 'MM/dd/yyyy';
  const locale = useLocale();

  let canSync = !!(account?.account_id && isUsingServer);
  if (!account) {
    // All accounts - check for any syncable account
    canSync = !!accounts.find(account => !!account.account_id) && isUsingServer;
  }

  // Only show the ability to make linked transfers on multi-account views.
  const showMakeTransfer = !account;

  function onToggleSplits() {
    if (tableRef.current) {
      splitsExpanded.dispatch({
        type: 'switch-mode',
        id: tableRef.current.getScrolledItem(),
      });

      setExpandSplitsPref(!(splitsExpanded.state.mode === 'expand'));
    }
  }

  const onSelect: AccountMenuProps['onMenuSelect'] = item => {
    if (item === 'toggle-splits') {
      onToggleSplits();
    } else if (item === 'import') {
      onImport();
    } else {
      onMenuSelect(item);
    }
  };

  const graphRef = useRef<HTMLDivElement>(null);

  useHotkeys(
    'ctrl+f, cmd+f, meta+f',
    e => {
      if (searchInput.current) {
        // Trigger browser-native find if user pressed search twice in a row
        if (document.activeElement === searchInput.current) {
          searchInput.current.blur();
        } else {
          e.preventDefault();
          searchInput.current.focus();
        }
      }
    },
    {
      enableOnFormTags: true,
      preventDefault: false,
      scopes: ['app'],
    },
    [searchInput],
  );
  useHotkeys(
    't',
    () => onAddTransaction(),
    {
      preventDefault: true,
      scopes: ['app'],
    },
    [onAddTransaction],
  );
  useHotkeys(
    'ctrl+i, cmd+i, meta+i',
    () => onImport(),
    {
      scopes: ['app'],
    },
    [onImport],
  );
  useHotkeys(
    'ctrl+b, cmd+b, meta+b',
    () => onSync(),
    {
      enabled: canSync && !isServerOffline,
      preventDefault: true,
      scopes: ['app'],
    },
    [onSync],
  );

  const isReading = account
    ? accountsSyncing.includes(account.id)
    : accountsSyncing.length > 0;
  const splitsItem = {
    name: 'toggle-splits',
    text:
      splitsExpanded.state.mode === 'collapse'
        ? t('Collapse split transactions')
        : t('Expand split transactions'),
  } as const;

  return (
    <>
      <View
        className={cx(
          KIT_CLASS,
          css({ flexShrink: 0, padding: '4px 24px 14px' }),
        )}
      >
        <Band
          place={place}
          lead={
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {account && isAccountFailedSync(account) && <FailedMark />}
                <AccountNameField
                  account={account}
                  accountName={accountName}
                  isNameEditable={isNameEditable}
                  saveNameError={saveNameError}
                  onSaveName={onSaveName}
                />
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '8px 18px',
                }}
              >
                <Balances
                  balanceQuery={balanceQuery}
                  showExtraBalances={showExtraBalances}
                  onToggleExtraBalances={onToggleExtraBalances}
                  account={account}
                  isFiltered={isFiltered}
                  filteredAmount={filteredAmount}
                />
                {!accountId && <MissingChip />}
              </View>
            </>
          }
        >
          {workingHard ? (
            <AnimatedLoading style={{ width: 20, height: 20, margin: 12 }} />
          ) : (
            <SelectedTransactionsButton
              getTransaction={id => transactions.find(t => t.id === id)}
              onShow={onShowTransactions}
              onDuplicate={onBatchDuplicate}
              onDelete={onBatchDelete}
              onEdit={onBatchEdit}
              onRunRules={onRunRules}
              onLinkSchedule={onBatchLinkSchedule}
              onUnlinkSchedule={onBatchUnlinkSchedule}
              onCreateRule={onCreateRule}
              onSetTransfer={onSetTransfer}
              onScheduleAction={onScheduleAction}
              showMakeTransfer={showMakeTransfer}
              onMakeAsSplitTransaction={onMakeAsSplitTransaction}
              onMakeAsNonSplitTransactions={onMakeAsNonSplitTransactions}
              onMergeTransactions={onMergeTransactions}
            />
          )}
          <View style={{ width: 250, marginRight: 6 }}>
            <HeadSearch
              label={t('Search')}
              value={search}
              inputRef={searchInput}
              onSearch={onSearch}
            />
          </View>
          {canSync && (
            <HintedButton
              icon="refresh"
              label={isServerOffline ? t('Bank Sync Offline') : t('Bank Sync')}
              isBusy={isReading}
              isDisabled={isServerOffline}
              onPress={onSync}
            />
          )}
          {!showEmptyMessage && (
            <HintedButton
              icon="plus"
              label={t('Add New')}
              onPress={onAddTransaction}
            />
          )}
          <FilterButton compact hover onApply={onApplyFilter} />
          {account && (
            <>
              <View ref={reconcileRef}>
                <HintedButton
                  icon="lock"
                  label={t('Reconcile')}
                  hint={
                    account.last_reconciled
                      ? t(
                          'Reconciled {{ relativeTimeAgo }} ({{ absoluteDate }})',
                          {
                            relativeTimeAgo: tsToRelativeTime(
                              account.last_reconciled,
                              locale,
                            ),
                            absoluteDate: formatDate(
                              new Date(parseInt(account.last_reconciled, 10)),
                              dateFormat,
                              { locale },
                            ),
                          },
                        )
                      : t('Not yet reconciled')
                  }
                  onPress={() => setReconcileOpen(true)}
                />
              </View>
              <Popover
                placement="bottom"
                triggerRef={reconcileRef}
                style={{ width: 275 }}
                isOpen={reconcileOpen}
                onOpenChange={() => setReconcileOpen(false)}
              >
                <ReconcileMenu
                  account={account}
                  onClose={() => setReconcileOpen(false)}
                  onReconcile={onReconcile}
                />
              </Popover>
            </>
          )}
          <DialogTrigger>
            <IconButton icon="more" label={t('Account menu')} />
            <Popover style={{ minWidth: 275 }}>
              <Dialog>
                {account ? (
                  <AccountMenu
                    account={account}
                    canSync={canSync}
                    showNetWorthChart={showNetWorthChart}
                    isSorted={isSorted}
                    showReconciled={showReconciled}
                    splitsItem={splitsItem}
                    onMenuSelect={onSelect}
                  />
                ) : (
                  <Menu
                    slot="close"
                    onMenuSelect={onSelect}
                    items={[
                      ...(isSorted
                        ? [
                            {
                              name: 'remove-sorting',
                              text: t('Remove all sorting'),
                            } as const,
                          ]
                        : []),
                      splitsItem,
                      { name: 'export', text: t('Export') },
                      {
                        name: 'toggle-net-worth-chart',
                        text: showNetWorthChart
                          ? t('Hide balance chart')
                          : t('Show balance chart'),
                      },
                      {
                        name: 'manage-columns',
                        text: t('Manage table columns'),
                      },
                    ]}
                  />
                )}
              </Dialog>
            </Popover>
          </DialogTrigger>
        </Band>

        <BalanceHistoryGraph
          ref={graphRef}
          accountId={accountId}
          style={{
            height: 'calc(5vh + 5vw)',
            margin: '14px 0 0',
            display: showNetWorthChart ? 'flex' : 'none',
          }}
        />

        {filterConditions?.length > 0 && (
          <FiltersStack
            conditions={filterConditions}
            conditionsOp={filterConditionsOp}
            onUpdateFilter={onUpdateFilter}
            onDeleteFilter={onDeleteFilter}
            onClearFilters={onClearFilters}
            onReloadSavedFilter={onReloadSavedFilter}
            filterId={filterId}
            savedFilters={savedFilters}
            onConditionsOpChange={onConditionsOpChange}
          />
        )}
      </View>
      {reconcileAmount != null && (
        <ReconcilingMessage
          targetBalance={reconcileAmount}
          balanceQuery={balanceQuery}
          onDone={onDoneReconciling}
          onCreateTransaction={onCreateReconciliationTransaction}
        />
      )}
    </>
  );
}

/** Beside the name of an account the bank did not answer for. */
function FailedMark() {
  const { t } = useTranslation();
  return (
    <View
      role="img"
      aria-label={t('O banco não respondeu')}
      style={{
        width: 11,
        height: 11,
        marginRight: 9,
        borderRadius: 999,
        backgroundColor: '#ffd166',
      }}
    />
  );
}

type AccountNameFieldProps = {
  account?: AccountEntity;
  accountName: string;
  isNameEditable: boolean;
  saveNameError?: ReactNode;
  onSaveName: (newName: string) => void;
};

function AccountNameField({
  account,
  accountName,
  isNameEditable,
  saveNameError,
  onSaveName,
}: AccountNameFieldProps) {
  const { t } = useTranslation();
  const [editingName, setEditingName] = useState(false);

  const handleSave = (newName: string) => {
    onSaveName(newName);
    setEditingName(false);
  };

  return (
    <View style={{ flexShrink: 0, alignItems: 'center' }}>
      {editingName ? (
        <>
          <InitialFocus>
            <Input
              defaultValue={accountName}
              onEnter={handleSave}
              onUpdate={handleSave}
              onEscape={() => setEditingName(false)}
              style={{
                fontSize: 18,
                fontWeight: 650,
                marginTop: -3,
                marginBottom: -4,
                marginLeft: -6,
                paddingTop: 2,
                paddingBottom: 2,
                width: Math.max(20, accountName.length) + 'ch',
              }}
            />
          </InitialFocus>
          {saveNameError && (
            <View style={{ color: '#ffd166' }}>{saveNameError}</View>
          )}
        </>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            whiteSpace: 'nowrap',
            gap: 3,
            '& .hover-visible': {
              opacity: 0,
              transition: 'opacity .25s',
            },
            '&:hover .hover-visible': {
              opacity: 1,
            },
          }}
        >
          <View
            role="heading"
            aria-level={1}
            style={{
              fontSize: 18,
              fontWeight: 650,
              letterSpacing: -0.2,
              marginRight: 5,
            }}
            data-testid="account-name"
          >
            {account && account.closed
              ? t('Closed: {{ accountName }}', { accountName })
              : accountName}
          </View>

          <View style={{ flexDirection: 'row', width: 50 }}>
            {isNameEditable && account && (
              <NotesButton
                id={`account-${account.id}`}
                defaultColor="currentColor"
              />
            )}
            {isNameEditable && (
              <Button
                variant="bare"
                aria-label={t('Edit account name')}
                className="hover-visible"
                onPress={() => setEditingName(true)}
              >
                <SvgPencil1
                  style={{ width: 12, height: 12, color: 'currentColor' }}
                />
              </Button>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

type AccountMenuItem =
  | 'link'
  | 'unlink'
  | 'close'
  | 'reopen'
  | 'import'
  | 'export'
  | 'remove-sorting'
  | 'toggle-splits'
  | 'toggle-reconciled'
  | 'toggle-net-worth-chart'
  | 'manage-columns';

type AccountMenuProps = {
  account: AccountEntity;
  canSync: boolean;
  showNetWorthChart: boolean;
  showReconciled: boolean;
  isSorted: boolean;
  splitsItem: { name: 'toggle-splits'; text: string };
  onMenuSelect: (item: AccountMenuItem) => void;
};

function AccountMenu({
  account,
  canSync,
  showNetWorthChart,
  showReconciled,
  isSorted,
  splitsItem,
  onMenuSelect,
}: AccountMenuProps) {
  const { t } = useTranslation();
  const syncServerStatus = useSyncServerStatus();

  return (
    <Menu
      slot="close"
      onMenuSelect={item => {
        onMenuSelect(item);
      }}
      items={[
        ...(isSorted
          ? [
              {
                name: 'remove-sorting',
                text: t('Remove all sorting'),
              } as const,
            ]
          : []),
        {
          name: 'toggle-net-worth-chart',
          text: showNetWorthChart
            ? t('Hide balance chart')
            : t('Show balance chart'),
        },
        {
          name: 'manage-columns',
          text: t('Manage table columns'),
        },
        {
          name: 'toggle-reconciled',
          text: showReconciled
            ? t('Hide reconciled transactions')
            : t('Show reconciled transactions'),
        },
        splitsItem,
        ...(account.closed
          ? []
          : [{ name: 'import', text: t('Import') } as const]),
        { name: 'export', text: t('Export') },
        ...(account && !account.closed
          ? canSync
            ? [
                {
                  name: 'unlink',
                  text: t('Unlink account'),
                } as const,
              ]
            : syncServerStatus === 'online'
              ? [
                  {
                    name: 'link',
                    text: t('Link account'),
                  } as const,
                ]
              : []
          : []),

        ...(account.closed
          ? [{ name: 'reopen', text: t('Reopen account') } as const]
          : [{ name: 'close', text: t('Close account') } as const]),
      ]}
    />
  );
}
