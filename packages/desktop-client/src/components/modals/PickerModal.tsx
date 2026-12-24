import React from 'react';
import type { ReactNode } from 'react';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { Modal, ModalCloseButton, ModalHeader } from '#components/common/Modal';
import { SectionLabel } from '#components/forms';

type PickerModalProps = {
  name: string;
  title: string;
  onClose?: () => void;
  children: (picker: {
    close: () => void;
    /** What the list inside needs to fill the sheet and no more. */
    listProps: { containerProps: { style: { height: string | number } } };
  }) => ReactNode;
};

/**
 * One thing out of a list: almost the whole screen on a phone, and a small box
 * by the keyboard on the desktop.
 */
export function PickerModal({
  name,
  title,
  onClose,
  children,
}: PickerModalProps) {
  const { isNarrowWidth } = useResponsive();
  const height = isNarrowWidth
    ? 'calc(var(--visual-viewport-height) * 0.85)'
    : 320;

  return (
    <Modal
      name={name}
      noAnimation={!isNarrowWidth}
      onClose={onClose}
      containerProps={{
        style: { height, backgroundColor: theme.menuAutoCompleteBackground },
      }}
    >
      {({ state }) => (
        <>
          {isNarrowWidth ? (
            <ModalHeader
              title={title}
              rightContent={<ModalCloseButton onPress={() => state.close()} />}
            />
          ) : (
            <SectionLabel
              title={title}
              style={{
                alignSelf: 'center',
                color: theme.menuAutoCompleteText,
                marginBottom: 10,
              }}
            />
          )}
          <View style={{ flex: 1 }}>
            {children({
              close: () => state.close(),
              listProps: {
                containerProps: {
                  style: { height: isNarrowWidth ? '90vh' : 275 },
                },
              },
            })}
          </View>
        </>
      )}
    </Modal>
  );
}
