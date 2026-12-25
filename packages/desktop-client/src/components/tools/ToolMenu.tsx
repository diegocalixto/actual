import React from 'react';
import { Dialog, DialogTrigger } from 'react-aria-components';
import { useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Menu } from '@actual-app/components/menu';
import { Popover } from '@actual-app/components/popover';

import { IconButton } from '#components/kit/PlaceHead';

type ToolMenuItem = {
  name: string;
  text: string;
  isDisabled?: boolean;
  onPress: () => void;
};

/** What a tool can do now and then: behind the four dots, by name. */
export function ToolMenu({ items }: { items: readonly ToolMenuItem[] }) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  return (
    <DialogTrigger>
      <IconButton icon="more" label={t('Menu')} />
      <Popover placement="bottom end" style={{ minWidth: 240 }}>
        <Dialog>
          <Menu
            slot="close"
            getItemStyle={() =>
              isNarrowWidth
                ? { minHeight: 44, padding: '0 18px', fontSize: 15 }
                : {}
            }
            items={items.map(({ name, text, isDisabled }) => ({
              name,
              text,
              disabled: isDisabled,
            }))}
            onMenuSelect={name =>
              items.find(item => item.name === name)?.onPress()
            }
          />
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
