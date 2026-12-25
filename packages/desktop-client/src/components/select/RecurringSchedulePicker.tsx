import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { CSSProperties, Dispatch, ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Input } from '@actual-app/components/input';
import { Menu } from '@actual-app/components/menu';
import { Popover } from '@actual-app/components/popover';
import { Select } from '@actual-app/components/select';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { sendCatch } from '@actual-app/core/platform/client/connection';
import * as monthUtils from '@actual-app/core/shared/months';
import type { RecurConfig, RecurPattern } from '@actual-app/core/types/models';
import type { WithRequired } from '@actual-app/core/types/util';

import { Modal } from '#components/common/Modal';
import { formButtonStyle, formSkinClass } from '#components/kit/FormLine';
import { KitButton } from '#components/kit/KitButton';
import { IconButton } from '#components/kit/PlaceHead';
import { useDateFormat } from '#hooks/useDateFormat';
import { useLocale } from '#hooks/useLocale';
import { formatDay } from '#insights/format';
import { getRecurringDescription } from '#util/schedule';

import { DateSelect } from './DateSelect';

// ex: There is no 6th Friday of the Month
const MAX_DAY_OF_WEEK_INTERVAL = 5;

function useFrequencyOptions() {
  const { t } = useTranslation();

  const FREQUENCY_OPTIONS = [
    { id: 'daily', name: t('Days') },
    { id: 'weekly', name: t('Weeks') },
    { id: 'monthly', name: t('Months') },
    { id: 'yearly', name: t('Years') },
  ] as const;

  return { FREQUENCY_OPTIONS };
}

const DAY_OF_MONTH_OPTIONS = [...Array(31).keys()].map(day => day + 1);

function useDayOfWeekOptions() {
  const { t } = useTranslation();

  const DAY_OF_WEEK_OPTIONS = [
    { id: 'SU', name: t('Sunday') },
    { id: 'MO', name: t('Monday') },
    { id: 'TU', name: t('Tuesday') },
    { id: 'WE', name: t('Wednesday') },
    { id: 'TH', name: t('Thursday') },
    { id: 'FR', name: t('Friday') },
    { id: 'SA', name: t('Saturday') },
  ] as const;

  return { DAY_OF_WEEK_OPTIONS };
}

function parsePatternValue(value: string | number) {
  if (value === 'last') {
    return -1;
  }
  return Number(value);
}

function parseConfig(config: Partial<RecurConfig>): StateConfig {
  return {
    start: monthUtils.currentDay(),
    interval: 1,
    frequency: 'monthly',
    patterns: [createMonthlyRecurrence(monthUtils.currentDay())],
    skipWeekend: false,
    weekendSolveMode: 'before',
    endMode: 'never',
    endOccurrences: 1,
    endDate: monthUtils.currentDay(),
    ...config,
  };
}

function unparseConfig(parsed: StateConfig): RecurConfig {
  return {
    ...parsed,
    interval: validInterval(parsed.interval),
    endOccurrences: validInterval(parsed.endOccurrences),
  };
}

function createMonthlyRecurrence(startDate: string) {
  return {
    value: parseInt(monthUtils.format(startDate, 'd')),
    type: 'day' as const,
  };
}

function boundedRecurrence({
  field,
  value,
  recurrence,
}: {
  recurrence: RecurPattern;
} & (
  | { field: 'type'; value: RecurPattern['type'] }
  | { field: 'value'; value: RecurPattern['value'] }
)) {
  if (
    (field === 'value' &&
      recurrence.type !== 'day' &&
      value > MAX_DAY_OF_WEEK_INTERVAL) ||
    (field === 'type' &&
      value !== 'day' &&
      recurrence.value > MAX_DAY_OF_WEEK_INTERVAL)
  ) {
    return { [field]: value, value: MAX_DAY_OF_WEEK_INTERVAL };
  }
  return { [field]: value };
}

type StateConfig = Omit<
  WithRequired<RecurConfig, 'patterns' | 'endDate' | 'weekendSolveMode'>,
  'interval' | 'endOccurrences'
> & {
  interval: number | string;
  endOccurrences: number | string;
};

type ReducerState = {
  config: StateConfig;
};

type UpdateRecurrenceAction =
  | {
      type: 'update-recurrence';
      recurrence: RecurPattern;
      field: 'type';
      value: RecurPattern['type'];
    }
  | {
      type: 'update-recurrence';
      recurrence: RecurPattern;
      field: 'value';
      value: RecurPattern['value'];
    };

type ChangeFieldAction<T extends keyof StateConfig> = {
  type: 'change-field';
  field: T;
  value: StateConfig[T];
};

type ReducerAction =
  | { type: 'replace-config'; config: StateConfig }
  | ChangeFieldAction<keyof StateConfig>
  | UpdateRecurrenceAction
  | { type: 'add-recurrence' }
  | { type: 'remove-recurrence'; recurrence: RecurPattern }
  | { type: 'set-skip-weekend'; skipWeekend: boolean }
  | { type: 'set-weekend-solve'; value: StateConfig['weekendSolveMode'] };

function reducer(state: ReducerState, action: ReducerAction): ReducerState {
  switch (action.type) {
    case 'replace-config':
      return { ...state, config: action.config };
    case 'change-field':
      return {
        ...state,
        config: {
          ...state.config,
          [action.field]: action.value,
          patterns:
            state.config.frequency !== 'monthly' ? [] : state.config.patterns,
        },
      };
    case 'update-recurrence':
      return {
        ...state,
        config: {
          ...state.config,
          patterns: state.config.patterns.map(p =>
            p === action.recurrence
              ? { ...action.recurrence, ...boundedRecurrence(action) }
              : p,
          ),
        },
      };
    case 'add-recurrence':
      return {
        ...state,
        config: {
          ...state.config,
          patterns: [
            ...(state.config.patterns || []),
            createMonthlyRecurrence(state.config.start),
          ],
        },
      };
    case 'remove-recurrence':
      return {
        ...state,
        config: {
          ...state.config,
          patterns: state.config.patterns.filter(p => p !== action.recurrence),
        },
      };
    case 'set-skip-weekend':
      return {
        ...state,
        config: {
          ...state.config,
          skipWeekend: action.skipWeekend,
        },
      };
    case 'set-weekend-solve':
      return {
        ...state,
        config: {
          ...state.config,
          weekendSolveMode: action.value,
        },
      };
    default:
      return state;
  }
}

function validInterval(interval: string | number) {
  const intInterval = Number(interval);
  return Number.isInteger(intInterval) && intInterval > 0 ? intInterval : 1;
}

/** The phone's own date field keeps to the edges a form there has. */
const FLUSH = { marginLeft: 0, marginRight: 0 } as const;

const CONTROL_STYLE = { ...formButtonStyle, flex: 1, minWidth: 0 } as const;

/** One part of the repetition: a word or two, and what it is set to. */
function Part({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View
      role="group"
      aria-label={label}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}
    >
      <View
        style={{
          width: 76,
          flexShrink: 0,
          minHeight: 46,
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            fontSize: 14.5,
            lineHeight: 1.25,
            color: 'var(--dfl-text-2)',
          }}
        >
          {label}
        </Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 8 }}>{children}</View>
    </View>
  );
}

function PartRow({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {children}
    </View>
  );
}

function MonthlyPatterns({
  config,
  dispatch,
}: {
  config: StateConfig;
  dispatch: Dispatch<ReducerAction>;
}) {
  const { t } = useTranslation();
  const { DAY_OF_WEEK_OPTIONS } = useDayOfWeekOptions();

  return (
    <>
      {config.patterns.map((recurrence, idx) => (
        <PartRow key={idx}>
          <Select
            options={[
              ...DAY_OF_MONTH_OPTIONS.map(opt => [opt, String(opt)] as const),
              Menu.line,
              [-1, t('Last')],
            ]}
            value={recurrence.value}
            onChange={value =>
              dispatch({
                type: 'update-recurrence',
                recurrence,
                field: 'value',
                value: parsePatternValue(value),
              })
            }
            style={CONTROL_STYLE}
          />
          <Select
            options={[
              ['day', t('Day')],
              Menu.line,
              ...DAY_OF_WEEK_OPTIONS.map(opt => [opt.id, opt.name] as const),
            ]}
            value={recurrence.type}
            onChange={value => {
              dispatch({
                type: 'update-recurrence',
                recurrence,
                field: 'type',
                value,
              });
            }}
            style={{ ...CONTROL_STYLE, flex: 1.6 }}
          />
          <IconButton
            icon="close"
            label={t('Remove recurrence')}
            onPress={() => dispatch({ type: 'remove-recurrence', recurrence })}
          />
        </PartRow>
      ))}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: config.patterns.length === 0 ? 46 : 32,
        }}
      >
        {config.patterns.length === 0 && (
          // With none chosen it is the day it starts on.
          <Text style={{ fontSize: 15.5, fontWeight: 600 }}>
            {monthUtils.format(config.start, 'd')}
          </Text>
        )}
        <KitButton
          size="small"
          onPress={() => dispatch({ type: 'add-recurrence' })}
        >
          {config.patterns.length === 0 ? t('Escolher dias') : t('Mais um dia')}
        </KitButton>
      </View>
    </>
  );
}

function RecurringScheduleTooltip({
  config: currentConfig,
  onClose,
  onSave,
}: {
  config: RecurConfig;
  onClose: () => void;
  onSave: (config: RecurConfig) => void;
}) {
  const { t } = useTranslation();
  const [previewDates, setPreviewDates] = useState<string[] | string | null>(
    null,
  );

  const { FREQUENCY_OPTIONS } = useFrequencyOptions();

  const [state, dispatch] = useReducer(reducer, {
    config: parseConfig(currentConfig),
  });
  const dateFormat = useDateFormat() || 'MM/dd/yyyy';

  useEffect(() => {
    dispatch({
      type: 'replace-config',
      config: parseConfig(currentConfig),
    });
  }, [currentConfig]);

  const { config } = state;

  const updateField = <Field extends keyof RecurConfig>(
    field: Field,
    value: StateConfig[Field],
  ) => dispatch({ type: 'change-field', field, value });

  useEffect(() => {
    async function run() {
      const { data, error } = await sendCatch('schedule/get-upcoming-dates', {
        config: unparseConfig(config),
        count: 4,
      });
      setPreviewDates(error ? t('Invalid rule') : data);
    }
    void run();
  }, [config, t]);

  if (previewDates == null) {
    return null;
  }

  return (
    <View
      className={formSkinClass}
      style={{ gap: 12, padding: 4, color: 'var(--dfl-text)' }}
    >
      <Part label={t('A cada')}>
        <PartRow>
          <Input
            id="interval"
            aria-label={t('Repeat every')}
            style={{ width: 76 }}
            type="number"
            min={1}
            onChangeValue={value => updateField('interval', value)}
            defaultValue={config.interval || 1}
          />
          <Select
            options={FREQUENCY_OPTIONS.map(opt => [opt.id, opt.name])}
            value={config.frequency}
            onChange={value => updateField('frequency', value)}
            style={CONTROL_STYLE}
          />
        </PartRow>
      </Part>
      {config.frequency === 'monthly' && (
        <Part label={t('No dia')}>
          <MonthlyPatterns config={config} dispatch={dispatch} />
        </Part>
      )}
      <Part label={t('Começa')}>
        <DateSelect
          id="start"
          inputProps={{ placeholder: t('Start Date'), style: FLUSH }}
          value={config.start}
          onSelect={value => updateField('start', value)}
          openOnFocus={false}
          dateFormat={dateFormat}
        />
      </Part>
      <Part label={t('Termina')}>
        <PartRow>
          <Select
            id="repeat_end_dropdown"
            options={[
              ['never', t('nunca')],
              ['after_n_occurrences', t('depois de')],
              ['on_date', t('no dia')],
            ]}
            value={config.endMode}
            onChange={value => updateField('endMode', value)}
            style={CONTROL_STYLE}
          />
          {config.endMode === 'after_n_occurrences' && (
            <>
              <Input
                id="end_occurrences"
                aria-label={t('occurrences')}
                style={{ width: 76 }}
                type="number"
                min={1}
                onChangeValue={value => updateField('endOccurrences', value)}
                defaultValue={config.endOccurrences || 1}
              />
              <Text>
                <Trans>vezes</Trans>
              </Text>
            </>
          )}
          {config.endMode === 'on_date' && (
            <View style={{ flex: 1 }}>
              <DateSelect
                id="end_date"
                inputProps={{ placeholder: t('End Date'), style: FLUSH }}
                value={config.endDate}
                onSelect={value => updateField('endDate', value)}
                openOnFocus={false}
                dateFormat={dateFormat}
              />
            </View>
          )}
        </PartRow>
      </Part>
      <Part label={t('No fim de semana')}>
        <Select
          id="solve_dropdown"
          options={[
            ['keep', t('fica no dia')],
            ['before', t('passa pra sexta')],
            ['after', t('passa pra segunda')],
          ]}
          value={config.skipWeekend ? config.weekendSolveMode : 'keep'}
          onChange={value => {
            dispatch({
              type: 'set-skip-weekend',
              skipWeekend: value !== 'keep',
            });
            if (value === 'before' || value === 'after') {
              dispatch({ type: 'set-weekend-solve', value });
            }
          }}
          style={formButtonStyle}
        />
      </Part>
      <Text
        style={{
          padding: '4px 0',
          textAlign: 'center',
          fontSize: 15,
          fontWeight: 600,
          color: 'var(--dfl-text-2)',
        }}
      >
        {typeof previewDates === 'string'
          ? previewDates
          : previewDates.map(formatDay).join(' · ')}
      </Text>
      <View
        style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}
      >
        <KitButton onPress={onClose}>
          <Trans>Cancel</Trans>
        </KitButton>
        <KitButton look="solid" onPress={() => onSave(unparseConfig(config))}>
          <Trans>Apply</Trans>
        </KitButton>
      </View>
    </View>
  );
}

type RecurringSchedulePickerProps = {
  value: RecurConfig;
  buttonStyle?: CSSProperties;
  /** What opens it, where a button of its own would not fit in. */
  renderTrigger?: (trigger: { text: string; open: () => void }) => ReactNode;
  onChange: (config: RecurConfig) => void;
};

export function RecurringSchedulePicker({
  value,
  buttonStyle,
  renderTrigger,
  onChange,
}: RecurringSchedulePickerProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const triggerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const dateFormat = useDateFormat() || 'MM/dd/yyyy';
  const locale = useLocale();

  function onSave(config: RecurConfig) {
    onChange(config);
    setIsOpen(false);
  }

  const recurringDescription = useMemo(
    () => getRecurringDescription(value, dateFormat, locale),
    [locale, value, dateFormat],
  );

  const tooltip = (
    <RecurringScheduleTooltip
      config={value}
      onClose={() => setIsOpen(false)}
      onSave={onSave}
    />
  );

  const text = value ? recurringDescription : t('No recurring date');

  return (
    <View>
      {renderTrigger ? (
        renderTrigger({ text, open: () => setIsOpen(true) })
      ) : (
        <Button
          ref={triggerRef}
          style={{ textAlign: 'left', ...buttonStyle }}
          onPress={() => setIsOpen(true)}
        >
          {text}
        </Button>
      )}

      {isNarrowWidth ? (
        <Modal
          name="recurring-schedule-picker"
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
        >
          {tooltip}
        </Modal>
      ) : (
        <Popover
          triggerRef={triggerRef}
          style={{
            padding: 14,
            width: 420,
            maxWidth: '100%',
            borderRadius: 18,
          }}
          placement="bottom start"
          isOpen={isOpen}
          onOpenChange={() => setIsOpen(false)}
        >
          {tooltip}
        </Popover>
      )}
    </View>
  );
}
