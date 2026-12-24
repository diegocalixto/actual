import React from 'react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Select } from '@actual-app/components/select';
import { View } from '@actual-app/components/view';

import {
  formButtonStyle,
  FormFold,
  FormLine,
  PressLine,
  SwitchLine,
} from '#components/kit/FormLine';
import { FIELD_LOOK } from '#components/kit/looks';

import { CustomUpcomingLength } from './CustomUpcomingLength';
import type {
  ScheduleEditFormDispatch,
  ScheduleFormFields,
} from './ScheduleEditForm';

const PRESETS = ['1', '7', '14', 'oneMonth', 'currentMonth'];
const FIRST_CUSTOM = '1-day';

/**
 * What hardly any schedule needs, behind one line: how early it shows up,
 * whether it writes itself down, and the rule it is underneath.
 */
export function ScheduleAdvanced({
  fields,
  dispatch,
  onEditRule,
  children,
}: {
  fields: ScheduleFormFields;
  dispatch: (action: ScheduleEditFormDispatch) => void;
  /** Left out where there is no rule yet. */
  onEditRule?: () => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const length = fields.custom_upcoming_length;
  const isCustom = length != null && !PRESETS.includes(length);

  const onChangeLength = (value: string | null) =>
    dispatch({ type: 'set-field', field: 'custom_upcoming_length', value });

  return (
    <FormFold title={t('Avançado')}>
      <SwitchLine
        look={FIELD_LOOK.entries}
        id="form_posts_transaction"
        isOn={fields.posts_transaction}
        note={<Trans>Cria o lançamento no dia, sem esperar o banco</Trans>}
        onToggle={value =>
          dispatch({ type: 'set-field', field: 'posts_transaction', value })
        }
      >
        <Trans>Lançar sozinho</Trans>
      </SwitchLine>
      <FormLine
        look={FIELD_LOOK.date}
        label={t('Upcoming length')}
        htmlFor="upcoming-length-field"
      >
        <View style={{ alignItems: 'flex-start' }}>
          <Select
            id="upcoming-length-field"
            style={formButtonStyle}
            options={[
              ['', t('Antecedência padrão')],
              ['1', t('1 day')],
              ['7', t('1 week')],
              ['14', t('2 weeks')],
              ['oneMonth', t('1 month')],
              ['currentMonth', t('End of the current month')],
              ['custom', t('Custom length')],
            ]}
            value={length == null ? '' : isCustom ? 'custom' : length}
            onChange={value =>
              onChangeLength(
                value === '' ? null : value === 'custom' ? FIRST_CUSTOM : value,
              )
            }
          />
          {isCustom && (
            <CustomUpcomingLength
              tempValue={
                /^[1-9]\d*-(day|week|month|year)$/.test(length)
                  ? length
                  : FIRST_CUSTOM
              }
              onChange={onChangeLength}
            />
          )}
        </View>
      </FormLine>
      {onEditRule && (
        <PressLine look={FIELD_LOOK.rule} onPress={onEditRule}>
          <Trans>Edit as rule</Trans>
        </PressLine>
      )}
      {children}
    </FormFold>
  );
}
