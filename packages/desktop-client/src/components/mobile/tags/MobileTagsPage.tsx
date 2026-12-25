import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { listen } from '@actual-app/core/platform/client/connection';
import { getNormalisedString } from '@actual-app/core/shared/normalisation';
import type { TagEntity } from '@actual-app/core/types/models';

import { IconButton } from '#components/kit/PlaceHead';
import { TagsMenu } from '#components/tags/TagsMenu';
import { ToolPage } from '#components/tools/ToolPage';
import { useNavigate } from '#hooks/useNavigate';
import { useTags } from '#hooks/useTags';
import { useUndo } from '#hooks/useUndo';
import { pushModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';
import {
  useDeleteTagsMutation,
  useHideTagsMutation,
  useUnhideTagsMutation,
} from '#tags';

import { MobileTagEditView } from './MobileTagEditView';
import { TagsList } from './TagsList';

/**
 * Tags on a phone. The list, its filter and its menu live at `/tags`; a tag
 * opens at `/tags?tag=<id>` and a new one at `/tags?new=1`, so the system
 * back gesture closes the form and returns to the list.
 */
export function MobileTagsPage() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showUndoNotification } = useUndo();
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState('');
  const { data: tags = [], isPlaceholderData, refetch } = useTags();
  const { mutate: deleteTags } = useDeleteTagsMutation();
  const { mutate: hideTags } = useHideTagsMutation();
  const { mutate: unhideTags } = useUnhideTagsMutation();

  // Same as the desktop table: an undo elsewhere can bring a tag back.
  useEffect(() => listen('undo-event', () => refetch({ cancelRefetch: true })));

  const editingTagId = searchParams.get('tag');
  const isCreating = searchParams.has('new');

  if (editingTagId !== null || isCreating) {
    return (
      <MobileTagEditView key={editingTagId ?? 'new'} tagId={editingTagId} />
    );
  }

  const normalisedFilter = getNormalisedString(filter);
  const filteredTags =
    filter === ''
      ? tags
      : tags.filter(tag =>
          getNormalisedString(tag.tag).includes(normalisedFilter),
        );

  const onTagPress = (tag: TagEntity) => {
    void navigate(`/tags?tag=${encodeURIComponent(tag.id)}`);
  };

  const onTagToggleHidden = (tag: TagEntity) => {
    if (tag.hidden) {
      unhideTags({ ids: [tag.id] });
    } else {
      hideTags({ ids: [tag.id] });
    }
  };

  const onTagDelete = (tag: TagEntity) => {
    dispatch(
      pushModal({
        modal: {
          name: 'confirm-delete',
          options: {
            message: t('Are you sure you want to delete the tag #{{tag}}?', {
              tag: tag.tag,
            }),
            onConfirm: () => {
              deleteTags(
                { ids: [tag.id] },
                {
                  onSuccess: () =>
                    showUndoNotification({
                      message: t('Tag #{{tag}} deleted', { tag: tag.tag }),
                    }),
                },
              );
            },
          },
        },
      }),
    );
  };

  return (
    <ToolPage
      title={t('Tags')}
      search={{
        label: t('Filter tags...'),
        value: filter,
        onSearch: setFilter,
      }}
      actions={
        <>
          <IconButton
            icon="plus"
            label={t('Add tag')}
            onPress={() => void navigate('/tags?new=1')}
          />
          <TagsMenu />
        </>
      }
    >
      <TagsList
        tags={filteredTags}
        isFiltered={filter !== '' && tags.length > 0}
        isLoading={isPlaceholderData}
        onTagPress={onTagPress}
        onTagToggleHidden={onTagToggleHidden}
        onTagDelete={onTagDelete}
      />
    </ToolPage>
  );
}
