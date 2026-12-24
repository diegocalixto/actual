import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';

import { LineIcon } from '#components/kit/LineIcon';

export function CompactFiltersButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="bare"
      aria-label={t('Filters')}
      onPress={onPress}
      style={{ minWidth: 28 }}
    >
      <LineIcon name="filter" size={21} weight={2.2} />
    </Button>
  );
}
