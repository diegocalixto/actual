// @ts-strict-ignore
import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { SvgCheveronDown } from '@actual-app/components/icons/v1';
import { View } from '@actual-app/components/view';
import { send, sendCatch } from '@actual-app/core/platform/client/connection';
import * as monthUtils from '@actual-app/core/shared/months';
import { q } from '@actual-app/core/shared/query';
import { amountToInteger, integerToAmount } from '@actual-app/core/shared/util';
import type {
  RecurConfig,
  ScheduleEntity,
} from '@actual-app/core/types/models';

import { formSkinClass, PressLine, SwitchLine } from '#components/kit/FormLine';
import { BankTile, IconTile } from '#components/kit/IconTile';
import { FIELD_LOOK } from '#components/kit/looks';
import { FormPage, FormPageNote } from '#components/mobile/FormPage';
import { InputField, TapField } from '#components/mobile/MobileForms';
import { AmountInput } from '#components/mobile/transactions/AmountInput';
import { OpSelect } from '#components/rules/RuleEditor';
import { updateScheduleConditions } from '#components/schedules/schedule-edit-utils';
import { ScheduleAdvanced } from '#components/schedules/ScheduleAdvanced';
import {
  isRange,
  isRepeating,
  ScheduleFormError,
  UpcomingDays,
  useAmountOpName,
} from '#components/schedules/ScheduleEditForm';
import type { AmountOp } from '#components/schedules/ScheduleEditForm';
import { ScheduleTransactions } from '#components/schedules/ScheduleTransactions';
import { RecurringSchedulePicker } from '#components/select/RecurringSchedulePicker';
import { BetweenAmountInput } from '#components/util/AmountInput';
import { useAccounts } from '#hooks/useAccounts';
import { useNavigate } from '#hooks/useNavigate';
import { usePayeeLook } from '#hooks/usePayeeLook';
import { usePayeesById } from '#hooks/usePayees';
import { useScheduleEdit } from '#hooks/useScheduleEdit';
import { useSelected } from '#hooks/useSelected';
import { useUndo } from '#hooks/useUndo';
import { pushModal } from '#modals/modalsSlice';
import { aqlQuery } from '#queries/aqlQuery';
import { useDispatch } from '#redux';

export function MobileScheduleEditPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const { showUndoNotification } = useUndo();
  const globalDispatch = useDispatch();
  const { data: payees } = usePayeesById();
  const { data: accounts = [] } = useAccounts();
  const lookFor = usePayeeLook();
  const nameOf = useAmountOpName();

  const adding = !id || id === 'new';

  // Create initial schedule if adding
  const initialSchedule = adding
    ? (() => {
        const date = {
          start: monthUtils.currentDay(),
          frequency: 'monthly',
          patterns: [],
          skipWeekend: false,
          weekendSolveMode: 'after',
          endMode: 'never',
          endOccurrences: 1,
          endDate: monthUtils.currentDay(),
        } satisfies RecurConfig;

        return {
          posts_transaction: false,
          _date: date,
          _conditions: [{ op: 'isapprox', field: 'date', value: date }],
          _actions: [],
        } satisfies Partial<ScheduleEntity>;
      })()
    : undefined;

  const { state, dispatch, isLoading } = useScheduleEdit({
    scheduleId: id,
    adding,
    initialSchedule,
    useGetScheduledAmount: true,
  });

  const selectedInst = useSelected('transactions', state.transactions, []);

  async function onSave() {
    dispatch({ type: 'form-error', error: null });
    if (!state.schedule) {
      return;
    }

    if (state.fields.name) {
      const { data: sameName } = await aqlQuery(
        q('schedules').filter({ name: state.fields.name }).select('id'),
      );
      if (sameName.length > 0 && sameName[0].id !== state.schedule.id) {
        dispatch({
          type: 'form-error',
          error: t('There is already a schedule with this name'),
        });
        return;
      }
    }

    const { error, conditions } = updateScheduleConditions(
      state.schedule,
      state.fields,
    );

    if (error) {
      dispatch({ type: 'form-error', error });
      return;
    }

    const res = await sendCatch(
      adding ? 'schedule/create' : 'schedule/update',
      {
        schedule: {
          id: state.schedule.id,
          posts_transaction: state.fields.posts_transaction,
          custom_upcoming_length: state.fields.custom_upcoming_length,
          name: state.fields.name,
        },
        conditions,
      },
    );

    if (res.error) {
      dispatch({
        type: 'form-error',
        error: t(
          'An error occurred while saving. Please visit https://actualbudget.org/contact/ for support.',
        ),
      });
      return;
    }

    if (adding) {
      await onLinkTransactions([...selectedInst.items], res.data);
    }

    showUndoNotification({
      message: adding
        ? t('Schedule created successfully')
        : t('Schedule saved successfully'),
    });

    // Navigate back to schedules list
    void navigate('/schedules');
  }

  async function onLinkTransactions(ids: string[], scheduleId?: string) {
    await send('transactions-batch-update', {
      updated: ids.map(id => ({
        id,
        schedule: scheduleId,
      })),
    });
    selectedInst.dispatch({ type: 'select-none' });
  }

  async function onUnlinkTransactions(ids: string[]) {
    await send('transactions-batch-update', {
      updated: ids.map(id => ({ id, schedule: null })),
    });
    selectedInst.dispatch({ type: 'select-none' });
  }

  const { schedule } = state;

  function onSwitchTransactions(mode: 'linked' | 'matched') {
    dispatch({ type: 'switch-transactions', mode });
    selectedInst.dispatch({ type: 'select-none' });
  }

  // This is derived from the date
  const repeats = isRepeating(state.fields.date);

  const scheduleTransactions = (
    <ScheduleTransactions
      adding={adding}
      transactions={state.transactions}
      transactionsMode={state.transactionsMode}
      selectedInst={selectedInst}
      onSwitchTransactions={onSwitchTransactions}
      onLinkTransactions={ids => onLinkTransactions(ids, schedule?.id)}
      onUnlinkTransactions={onUnlinkTransactions}
    />
  );

  async function onDelete() {
    if (!id) {
      return;
    }
    await send('schedule/delete', { id });
    showUndoNotification({ message: t('Schedule deleted successfully') });
    void navigate('/schedules');
  }

  const onBack = () => void navigate(-1);

  if (isLoading || !schedule) {
    return (
      <FormPage title={t('Schedule')} onBack={onBack}>
        <FormPageNote>
          {isLoading ? t('Loading...') : t('Schedule not found')}
        </FormPageNote>
      </FormPage>
    );
  }

  const { fields } = state;
  const payeeName =
    (fields.payee && payees && payees[fields.payee]?.name) || '';
  const account = accounts.find(({ id }) => id === fields.account);

  return (
    <FormPage
      title={fields.name || payeeName || t('New schedule')}
      onBack={onBack}
      onSave={() => void onSave()}
      head={
        <View style={{ alignItems: 'center', gap: 6 }}>
          {isRange(fields.amount) ? (
            <View className={formSkinClass} style={{ width: '100%' }}>
              <BetweenAmountInput
                defaultValue={fields.amount}
                onChange={value =>
                  dispatch({ type: 'set-field', field: 'amount', value })
                }
              />
            </View>
          ) : (
            <AmountInput
              value={integerToAmount(fields.amount ?? 0)}
              negate
              onChange={value =>
                dispatch({
                  type: 'set-field',
                  field: 'amount',
                  value: amountToInteger(value),
                })
              }
              variant="large"
            />
          )}
          <OpSelect
            ops={['isapprox', 'is', 'isbetween']}
            value={fields.amountOp as AmountOp}
            formatOp={nameOf}
            style={{ minHeight: 40, padding: '0 14px', color: '#ffffff' }}
            onChange={(_, op) =>
              dispatch({ type: 'set-field', field: 'amountOp', value: op })
            }
          />
        </View>
      }
    >
      <ScheduleFormError error={state.error} />
      <InputField
        aria-label={t('Schedule Name')}
        tile={<IconTile look={FIELD_LOOK.note} />}
        placeholder={t('Name')}
        value={fields.name ?? ''}
        onChangeValue={value =>
          dispatch({ type: 'set-field', field: 'name', value })
        }
      />
      <TapField
        aria-label={`${t('Payee')}: ${payeeName}`}
        tile={
          <IconTile
            look={lookFor({ id: fields.payee, name: payeeName || fields.name })}
          />
        }
        placeholder={t('Who did you pay?')}
        value={payeeName}
        rightContent={chevron}
        onPress={() =>
          globalDispatch(
            pushModal({
              modal: {
                name: 'payee-autocomplete',
                options: {
                  onSelect: value =>
                    dispatch({ type: 'set-field', field: 'payee', value }),
                },
              },
            }),
          )
        }
      />
      <TapField
        aria-label={`${t('Account')}: ${account?.name ?? ''}`}
        tile={<BankTile name={account?.name ?? ''} />}
        placeholder={t('Select an account')}
        value={account?.name}
        rightContent={chevron}
        onPress={() =>
          globalDispatch(
            pushModal({
              modal: {
                name: 'account-autocomplete',
                options: {
                  onSelect: value =>
                    dispatch({ type: 'set-field', field: 'account', value }),
                },
              },
            }),
          )
        }
      />
      {isRepeating(fields.date) ? (
        <RecurringSchedulePicker
          value={fields.date}
          renderTrigger={({ text, open }) => (
            <TapField
              aria-label={`${t('Date')}: ${text}`}
              tile={<IconTile look={FIELD_LOOK.date} />}
              value={text}
              rightContent={chevron}
              onPress={open}
            />
          )}
          onChange={value =>
            dispatch({ type: 'set-field', field: 'date', value })
          }
        />
      ) : (
        <InputField
          type="date"
          aria-label={t('Date')}
          tile={<IconTile look={FIELD_LOOK.date} />}
          required
          style={{ minWidth: 150, appearance: 'none' }}
          value={fields.date ?? ''}
          onChangeValue={value =>
            value && dispatch({ type: 'set-field', field: 'date', value })
          }
        />
      )}
      {repeats && state.upcomingDates && (
        <View style={{ padding: '0 20px 8px 84px' }}>
          <UpcomingDays dates={state.upcomingDates} />
        </View>
      )}
      <SwitchLine
        look={FIELD_LOOK.repeat}
        id="form_repeats"
        isOn={repeats}
        onToggle={value => dispatch({ type: 'set-repeats', repeats: value })}
      >
        <Trans>Repeats</Trans>
      </SwitchLine>
      <ScheduleAdvanced
        fields={fields}
        dispatch={dispatch}
        onEditRule={
          !adding && schedule.rule
            ? () => void navigate(`/rules/${schedule.rule}`)
            : undefined
        }
      >
        {!adding && scheduleTransactions}
      </ScheduleAdvanced>
      {adding ? (
        scheduleTransactions
      ) : (
        <PressLine look={FIELD_LOOK.remove} onPress={() => void onDelete()}>
          <Trans>Excluir agendamento</Trans>
        </PressLine>
      )}
    </FormPage>
  );
}

const chevron = (
  <SvgCheveronDown
    width={14}
    height={14}
    style={{ color: 'var(--dfl-text-2)', marginRight: 8 }}
  />
);
