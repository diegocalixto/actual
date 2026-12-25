import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import type { CSSProperties } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { useQuery } from '@tanstack/react-query';

import { PressLine } from '#components/kit/FormLine';
import { IconTile } from '#components/kit/IconTile';
import { FIELD_LOOK } from '#components/kit/looks';
import { FormPage, FormPageNote } from '#components/mobile/FormPage';
import { InputField } from '#components/mobile/MobileForms';
import { useNavigate } from '#hooks/useNavigate';
import { useTagCSS } from '#hooks/useTagCSS';
import { useUndo } from '#hooks/useUndo';
import { pushModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';
import {
  tagQueries,
  useCreateTagMutation,
  useDeleteTagsMutation,
  useHideTagsMutation,
  useUnhideTagsMutation,
  useUpdateTagMutation,
} from '#tags';

import { TagColorField } from './TagColorField';
import {
  getTagNameProblem,
  isValidTagColor,
  stripTagWhitespace,
  TAG_COLOR,
} from './tagRules';
import { useGoBack } from './useGoBack';

const FIELD_ERROR_STYLE = {
  color: theme.errorText,
  fontSize: 13,
  padding: '0 20px 8px 84px',
} satisfies CSSProperties;

type MobileTagEditViewProps = {
  /** The tag being edited, or `null` to create a new one. */
  tagId: string | null;
};

/**
 * Create a tag, or edit one, on a phone. The fields and rules are the
 * desktop table's: a new tag gets a name, a description and a colour; an
 * existing tag keeps its name (the desktop does not rename tags) and can
 * change its colour and description, be hidden or shown, deleted, or list
 * its transactions (`MobileTagTransactionsPage`).
 */
export function MobileTagEditView({ tagId }: MobileTagEditViewProps) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const goBack = useGoBack('/tags');
  const { showUndoNotification } = useUndo();
  const getTagCSS = useTagCSS();

  // Every tag, hidden ones included: a hidden tag can still be opened here,
  // and a new name must not collide with one.
  const { data: allTags = [], isPlaceholderData } = useQuery(tagQueries.list());
  const tag = tagId ? allTags.find(candidate => candidate.id === tagId) : null;
  const isNew = tagId === null;

  const [name, setName] = useState('');
  const [draftDescription, setDraftDescription] = useState<string | null>(null);
  // `undefined` = untouched, so the stored colour shows until one is picked.
  const [draftColor, setDraftColor] = useState<string | null | undefined>(
    undefined,
  );

  const { mutate: createTag, isPending: isCreating } = useCreateTagMutation();
  const { mutate: updateTag, isPending: isUpdating } = useUpdateTagMutation();
  const { mutate: deleteTags } = useDeleteTagsMutation();
  const { mutate: hideTags } = useHideTagsMutation();
  const { mutate: unhideTags } = useUnhideTagsMutation();

  const description = draftDescription ?? tag?.description ?? '';
  const color = draftColor !== undefined ? draftColor : (tag?.color ?? null);

  if (!isNew && !tag) {
    return (
      <FormPage title={t('Edit tag')} onBack={goBack}>
        <FormPageNote>
          {isPlaceholderData ? (
            <Trans>Loading…</Trans>
          ) : (
            <Trans>This tag no longer exists.</Trans>
          )}
        </FormPageNote>
      </FormPage>
    );
  }

  const nameProblem = isNew
    ? getTagNameProblem(
        name,
        allTags.map(existing => existing.tag),
      )
    : null;
  const canSave =
    nameProblem === null &&
    isValidTagColor(color) &&
    !isCreating &&
    !isUpdating;

  const onSave = () => {
    if (!canSave) {
      return;
    }
    if (tag) {
      updateTag({ tag: { ...tag, color, description } }, { onSuccess: goBack });
    } else {
      createTag(
        { tag: { tag: name, color, description } },
        { onSuccess: goBack },
      );
    }
  };

  const onViewTransactions = () => {
    if (!tag) {
      return;
    }
    void navigate(`/tags/${encodeURIComponent(tag.id)}/transactions`);
  };

  const onToggleHidden = () => {
    if (!tag) {
      return;
    }
    const mutate = tag.hidden ? unhideTags : hideTags;
    mutate({ ids: [tag.id] });
  };

  const onDelete = () => {
    if (!tag) {
      return;
    }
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
                  onSuccess: () => {
                    showUndoNotification({
                      message: t('Tag #{{tag}} deleted', { tag: tag.tag }),
                    });
                    goBack();
                  },
                },
              );
            },
          },
        },
      }),
    );
  };

  const shownName = tag ? tag.tag : name;

  return (
    <FormPage
      title={isNew ? t('New tag') : t('Edit tag')}
      onBack={goBack}
      onSave={onSave}
      saveLabel={isNew ? <Trans>Add tag</Trans> : <Trans>Save</Trans>}
      isSaveDisabled={!canSave}
      head={
        <View style={{ alignItems: 'center', minHeight: 34 }}>
          <span
            className={getTagCSS(tag ? tag.tag : '', { color })}
            style={{ fontSize: 19, fontWeight: 600, maxWidth: '100%' }}
          >
            #{shownName || t('New tag')}
          </span>
        </View>
      }
    >
      <InputField
        aria-label={t('Name')}
        tile={<IconTile look={{ glyph: 'tag', color: color ?? TAG_COLOR }} />}
        placeholder={t('Name')}
        value={shownName}
        disabled={!isNew}
        autoFocus={isNew}
        aria-invalid={
          nameProblem === 'invalid' || nameProblem === 'duplicate'
            ? true
            : undefined
        }
        onChangeValue={value => setName(stripTagWhitespace(value))}
        onEnter={onSave}
      />
      {nameProblem === 'invalid' && (
        <Text style={FIELD_ERROR_STYLE}>
          <Trans>A tag name cannot contain # or spaces.</Trans>
        </Text>
      )}
      {nameProblem === 'duplicate' && (
        <Text style={FIELD_ERROR_STYLE}>
          <Trans>A tag with this name already exists.</Trans>
        </Text>
      )}
      <InputField
        aria-label={t('Description')}
        tile={<IconTile look={FIELD_LOOK.note} />}
        placeholder={t('Description')}
        value={description}
        onChangeValue={setDraftDescription}
        onEnter={onSave}
      />
      <View
        role="group"
        aria-label={t('Color')}
        style={{ flexShrink: 0, padding: '10px 12px 14px' }}
      >
        <TagColorField
          value={color}
          onChange={setDraftColor}
          allowDefault={isNew}
        />
      </View>
      {tag && (
        <>
          <PressLine look={FIELD_LOOK.entries} onPress={onViewTransactions}>
            <Trans>View Transactions</Trans>
          </PressLine>
          <PressLine look={FIELD_LOOK.hide} onPress={onToggleHidden}>
            {tag.hidden ? <Trans>Unhide tag</Trans> : <Trans>Hide tag</Trans>}
          </PressLine>
          <PressLine look={FIELD_LOOK.remove} onPress={onDelete}>
            <Trans>Delete tag</Trans>
          </PressLine>
        </>
      )}
    </FormPage>
  );
}
