import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { InitialFocus } from '@actual-app/components/initial-focus';
import { Input } from '@actual-app/components/input';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { RecurConfig } from '@actual-app/core/types/models';

import {
  formButtonStyle,
  FormLine,
  formSkinClass,
} from '#components/kit/FormLine';
import { BankTile, IconTile } from '#components/kit/IconTile';
import { FIELD_LOOK } from '#components/kit/looks';
import { ToggleField } from '#components/mobile/MobileForms';
import { OpSelect } from '#components/rules/RuleEditor';
import { DateSelect } from '#components/select/DateSelect';
import { RecurringSchedulePicker } from '#components/select/RecurringSchedulePicker';
import { AmountInput, BetweenAmountInput } from '#components/util/AmountInput';
import { GenericInput } from '#components/util/GenericInput';
import { useAccount } from '#hooks/useAccount';
import { useDateFormat } from '#hooks/useDateFormat';
import { usePayeeLook } from '#hooks/usePayeeLook';
import { formatDay } from '#insights/format';

export type ScheduleFormFields = {
  payee: null | string;
  account: null | string;
  amount: null | number | { num1: number; num2: number };
  amountOp: null | string;
  date: null | string | RecurConfig;
  posts_transaction: boolean;
  custom_upcoming_length: null | string;
  name: null | string;
};

export type ScheduleEditFormDispatch =
  | {
      type: 'set-field';
      field: 'name' | 'account' | 'payee';
      value: string;
    }
  | {
      type: 'set-field';
      field: 'amountOp';
      value: 'is' | 'isbetween' | 'isapprox';
    }
  | {
      type: 'set-field';
      field: 'amount';
      value: number | { num1: number; num2: number };
    }
  | {
      type: 'set-field';
      field: 'date';
      value: string | RecurConfig;
    }
  | {
      type: 'set-field';
      field: 'posts_transaction';
      value: boolean;
    }
  | {
      type: 'set-field';
      field: 'custom_upcoming_length';
      value: string | null;
    }
  | {
      type: 'set-repeats';
      repeats: boolean;
    };

/** How the amount is to be read: the bank may bring it a little different. */
export type AmountOp = 'is' | 'isapprox' | 'isbetween';

export function useAmountOpName(): (op: string) => string {
  const { t } = useTranslation();
  return op => {
    switch (op) {
      case 'is':
        return t('is exactly');
      case 'isapprox':
        return t('is approximately');
      case 'isbetween':
        return t('entre dois valores');
      default:
        throw new Error('Invalid op for select: ' + op);
    }
  };
}

/** The days it comes next: what tells a repetition was understood. */
export function UpcomingDays({ dates }: { dates: readonly string[] }) {
  return (
    <Text style={{ fontSize: 14, color: 'var(--dfl-text-2)' }}>
      {dates.map(formatDay).join(' · ')}
    </Text>
  );
}

type ScheduleEditFormProps = {
  fields: ScheduleFormFields;
  dispatch: (action: ScheduleEditFormDispatch) => void;
  upcomingDates: null | string[];
  repeats: boolean;
};

/** The fields of a schedule on the desktop, one line for each. */
export function ScheduleEditForm({
  fields,
  dispatch,
  upcomingDates,
  repeats,
}: ScheduleEditFormProps) {
  const { t } = useTranslation();
  const dateFormat = useDateFormat() || 'MM/dd/yyyy';
  const nameOf = useAmountOpName();
  const lookFor = usePayeeLook();
  const account = useAccount(fields.account ?? '');

  return (
    <View className={formSkinClass} style={{ flexShrink: 0, gap: 14 }}>
      <FormLine
        look={FIELD_LOOK.note}
        label={t('Schedule Name')}
        htmlFor="name-field"
      >
        <InitialFocus>
          <Input
            id="name-field"
            value={fields.name ?? ''}
            placeholder={t('Name')}
            onChangeValue={value =>
              dispatch({ type: 'set-field', field: 'name', value })
            }
          />
        </InitialFocus>
      </FormLine>

      <View style={{ flexDirection: 'row', gap: 20 }}>
        <View style={{ flex: 1 }}>
          <FormLine
            tile={
              <IconTile
                look={lookFor({ id: fields.payee, name: fields.name })}
                size={46}
              />
            }
          >
            <GenericInput
              type="id"
              field="payee"
              value={fields.payee || ''}
              onChange={(id: string) =>
                dispatch({ type: 'set-field', field: 'payee', value: id })
              }
            />
          </FormLine>
        </View>
        <View style={{ flex: 1 }}>
          <FormLine tile={<BankTile name={account?.name ?? ''} size={46} />}>
            <GenericInput
              type="id"
              field="account"
              value={fields.account || ''}
              onChange={(id: string) =>
                dispatch({ type: 'set-field', field: 'account', value: id })
              }
            />
          </FormLine>
        </View>
      </View>

      <FormLine
        look={FIELD_LOOK.amount}
        label={t('Amount')}
        htmlFor="amount-field"
        end={
          <OpSelect
            ops={['isapprox', 'is', 'isbetween']}
            value={fields.amountOp as AmountOp}
            formatOp={nameOf}
            style={{ padding: '8px 10px', color: 'var(--dfl-text-2)' }}
            onChange={(_, op) =>
              dispatch({ type: 'set-field', field: 'amountOp', value: op })
            }
          />
        }
      >
        {isRange(fields.amount) ? (
          <BetweenAmountInput
            defaultValue={fields.amount}
            onChange={value =>
              dispatch({ type: 'set-field', field: 'amount', value })
            }
          />
        ) : (
          <AmountInput
            id="amount-field"
            value={fields.amount ?? 0}
            style={{ borderRadius: 12 }}
            onUpdate={value =>
              dispatch({ type: 'set-field', field: 'amount', value })
            }
          />
        )}
      </FormLine>

      <FormLine
        look={FIELD_LOOK.date}
        label={t('Date')}
        end={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <label
              htmlFor="form_repeats"
              style={{ fontSize: 15, fontWeight: 600 }}
            >
              <Trans>Repeats</Trans>
            </label>
            <ToggleField
              id="form_repeats"
              isOn={repeats}
              onToggle={value =>
                dispatch({ type: 'set-repeats', repeats: value })
              }
            />
          </View>
        }
      >
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '6px 14px',
          }}
        >
          {isRepeating(fields.date) ? (
            <RecurringSchedulePicker
              value={fields.date}
              buttonStyle={formButtonStyle}
              onChange={value =>
                dispatch({ type: 'set-field', field: 'date', value })
              }
            />
          ) : (
            <DateSelect
              value={fields.date ?? ''}
              onSelect={date =>
                dispatch({ type: 'set-field', field: 'date', value: date })
              }
              dateFormat={dateFormat}
            />
          )}
          {repeats && upcomingDates && <UpcomingDays dates={upcomingDates} />}
        </View>
      </FormLine>
    </View>
  );
}

/** Two amounts and what is between them, rather than one. */
export function isRange(
  amount: ScheduleFormFields['amount'],
): amount is { num1: number; num2: number } {
  return typeof amount === 'object' && amount !== null;
}

export function isRepeating(
  date: ScheduleFormFields['date'],
): date is RecurConfig {
  return typeof date === 'object' && date !== null;
}

/** Why it was not kept. */
export function ScheduleFormError({ error }: { error: string | null }) {
  return error ? (
    <Text
      role="alert"
      style={{ fontSize: 14.5, fontWeight: 600, color: theme.errorText }}
    >
      {error}
    </Text>
  ) : null;
}
