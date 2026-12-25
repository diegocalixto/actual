import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { View } from '@actual-app/components/view';
import { listen } from '@actual-app/core/platform/client/connection';
import { getNormalisedString } from '@actual-app/core/shared/normalisation';

import { HintedButton } from '#components/kit/PlaceHead';
import { EmptyList } from '#components/tools/ToolList';
import { ToolPage } from '#components/tools/ToolPage';
import { SelectedProvider, useSelected } from '#hooks/useSelected';
import { useTags } from '#hooks/useTags';

import { SelectedTagsButton } from './SelectedTagsButton';
import { TagCreationRow } from './TagCreationRow';
import { TagsHeader } from './TagsHeader';
import { TagsList } from './TagsList';
import { TagsMenu } from './TagsMenu';

export function ManageTags() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState('');
  const [hoveredTag, setHoveredTag] = useState<string>();
  const [create, setCreate] = useState(false);
  const { data: tags = [], refetch } = useTags();

  useEffect(() => listen('undo-event', () => refetch({ cancelRefetch: true })));

  const filteredTags = useMemo(() => {
    return filter === ''
      ? tags
      : tags.filter(tag =>
          getNormalisedString(tag.tag).includes(getNormalisedString(filter)),
        );
  }, [filter, tags]);

  const selectedInst = useSelected('manage-tags', filteredTags, []);

  return (
    <SelectedProvider instance={selectedInst}>
      <ToolPage
        title={t('Tags')}
        search={{
          label: t('Filter tags...'),
          value: filter,
          onSearch: setFilter,
        }}
        actions={
          <>
            <HintedButton
              icon="plus"
              label={t('Add tag')}
              onPress={() => setCreate(true)}
            />
            <TagsMenu />
          </>
        }
      >
        <View style={{ flex: 1, minHeight: 0, paddingTop: 10 }}>
          {selectedInst.items.size > 0 && (
            <View style={{ flexShrink: 0, alignItems: 'flex-start' }}>
              <SelectedTagsButton />
            </View>
          )}
          {(create || tags.length > 0) && <TagsHeader />}
          {create && (
            <TagCreationRow onClose={() => setCreate(false)} tags={tags} />
          )}
          {tags.length > 0 ? (
            <TagsList
              tags={filteredTags}
              hoveredTag={hoveredTag}
              onHover={id => setHoveredTag(id ?? undefined)}
            />
          ) : (
            !create && (
              <EmptyList isLoading={false}>
                {t("Write #name in a transaction's notes to tag it.")}
              </EmptyList>
            )
          )}
        </View>
      </ToolPage>
    </SelectedProvider>
  );
}
