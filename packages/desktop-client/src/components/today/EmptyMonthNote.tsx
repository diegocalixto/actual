import React from 'react';
import { useTranslation } from 'react-i18next';

import { CardNote } from '#components/kit/Card';
import { formatMonth } from '#insights/format';

/** A month with nothing in it: nothing was spent, or the banks were not read. */
export function EmptyMonthNote({
  month,
  until,
}: {
  month: string;
  /** The last day the banks were read, when it is not today. */
  until: string | null;
}) {
  const { t } = useTranslation();
  const isUnread = until !== null && until.slice(0, 7) < month;

  return (
    <CardNote>
      {isUnread
        ? t('Os bancos ainda não foram lidos em {{month}}.', {
            month: formatMonth(month),
          })
        : t('Nenhum gasto neste mês.')}
    </CardNote>
  );
}
