import React from 'react';
import { useTranslation } from 'react-i18next';

import { ToolMenu } from '#components/tools/ToolMenu';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { useDiscoverTagsMutation } from '#tags';

/** What the page of tags does now and then, on the phone and the desktop. */
export function TagsMenu() {
  const { t } = useTranslation();
  const { mutate: discoverTags } = useDiscoverTagsMutation();
  const [showHidden, setShowHidden] = useSyncedPref('show-hidden-tags');
  const isShowingHidden = showHidden === 'true';

  return (
    <ToolMenu
      items={[
        {
          name: 'hidden',
          text: isShowingHidden
            ? t("Don't show hidden tags")
            : t('Show hidden tags'),
          onPress: () => setShowHidden(isShowingHidden ? 'false' : 'true'),
        },
        {
          name: 'discover',
          text: t('Discover new tags'),
          onPress: () => discoverTags(),
        },
      ]}
    />
  );
}
