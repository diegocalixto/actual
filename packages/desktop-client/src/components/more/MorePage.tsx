import React from 'react';
import { useTranslation } from 'react-i18next';

import { useMoreItems } from '#components/appshell/navigation';
import { GlyphLinks } from '#components/kit/GlyphLinks';
import { KitPage } from '#components/kit/KitPage';
import { sortQuestions } from '#insights/questions';
import { useAutopilot } from '#insights/useInsights';

/**
 * Mais: everything that is not for every day. A drawing and a name for each;
 * what it is for is found inside.
 */
export function MorePage() {
  const { t } = useTranslation();
  const { status } = useAutopilot();
  const { open } = sortQuestions(status?.questions);
  const links = useMoreItems().map(item =>
    item.id === 'review' ? { ...item, count: open.length } : item,
  );

  return (
    <KitPage title={t('Mais')} place="more">
      <GlyphLinks links={links} />
    </KitPage>
  );
}
