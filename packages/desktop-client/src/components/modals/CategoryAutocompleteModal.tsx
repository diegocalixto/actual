import React from 'react';
import { useTranslation } from 'react-i18next';

import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';

import { CategoryAutocomplete } from '#components/autocomplete/CategoryAutocomplete';
import {
  PickerItem,
  usePickerTileSize,
} from '#components/autocomplete/PickerItem';
import { CategoryTile } from '#components/kit/IconTile';
import { SheetNameProvider } from '#hooks/useSheetName';
import type { Modal as ModalType } from '#modals/modalsSlice';

import { PickerModal } from './PickerModal';

type CategoryAutocompleteModalProps = Extract<
  ModalType,
  { name: 'category-autocomplete' }
>['options'];

export function CategoryAutocompleteModal({
  title,
  month,
  onSelect,
  categoryGroups,
  showHiddenCategories,
  showNoneOption,
  closeOnSelect,
  clearOnSelect,
  onClose,
}: CategoryAutocompleteModalProps) {
  const { t } = useTranslation();
  const tileSize = usePickerTileSize();

  return (
    <PickerModal
      name="category-autocomplete"
      title={title || t('Category')}
      onClose={onClose}
    >
      {({ close, listProps }) => (
        <>
          <View style={{ flex: 1 }}>
            <SheetNameProvider
              name={month ? monthUtils.sheetForMonth(month) : ''}
            >
              <CategoryAutocomplete
                focused
                embedded
                closeOnBlur={false}
                closeOnSelect={closeOnSelect}
                clearOnSelect={clearOnSelect}
                showSplitOption={false}
                onClose={close}
                {...listProps}
                onSelect={onSelect}
                categoryGroups={categoryGroups}
                showHiddenCategories={showHiddenCategories}
                value={null}
              />
            </SheetNameProvider>
          </View>
          {showNoneOption && (
            <PickerItem
              tile={<CategoryTile id={null} name={null} size={tileSize} />}
              name={t('Uncategorized')}
              embedded
              style={{ flexShrink: 0, marginTop: 8 }}
              onClick={() => {
                onSelect(null, '');
                close();
              }}
            />
          )}
        </>
      )}
    </PickerModal>
  );
}
