import React from 'react';
import { useTranslation } from 'react-i18next';

import { HeadChip } from '#components/kit/PlaceHead';
import { useNavigate } from '#hooks/useNavigate';
import { sortQuestions } from '#insights/questions';
import { useAutopilot } from '#insights/useInsights';

/** On top of the statement: what the app could not tell, and where to say it. */
export function MissingChip() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { status } = useAutopilot();
  const missing = sortQuestions(status?.questions).open.length;

  return (
    missing > 0 && (
      <HeadChip tone="warn" onPress={() => void navigate('/review')}>
        {t('{{number}} sem categoria', { number: missing })}
      </HeadChip>
    )
  );
}
