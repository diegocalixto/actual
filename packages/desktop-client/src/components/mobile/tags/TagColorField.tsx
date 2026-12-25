import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Input } from '@actual-app/components/input';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { formSkinClass } from '#components/kit/FormLine';
import { LineIcon } from '#components/kit/LineIcon';

import { isValidTagColor } from './tagRules';

// The saturated half of the desktop colour picker's palette
// (`@actual-app/components/color-picker`). Any other colour is still one hex
// code away in the field below the swatches, as it is on the desktop.
const TAG_COLORS = [
  '#690CB0',
  '#D32F2F',
  '#C2185B',
  '#7B1FA2',
  '#512DA8',
  '#303F9F',
  '#1976D2',
  '#0288D1',
  '#0097A7',
  '#00796B',
  '#388E3C',
  '#689F38',
  '#AFB42B',
  '#FBC02D',
  '#FFA000',
  '#F57C00',
  '#E64A19',
  '#5D4037',
  '#616161',
  '#455A64',
];

const SWATCH_SIZE = 44;

type TagColorFieldProps = {
  value: string | null;
  onChange: (color: string | null) => void;
  /**
   * Creating a tag may keep the theme's default colour; the desktop editor of
   * an existing tag only ever sets a colour, so editing offers the same.
   */
  allowDefault: boolean;
};

export function TagColorField({
  value,
  onChange,
  allowDefault,
}: TagColorFieldProps) {
  const { t } = useTranslation();
  const [hexText, setHexText] = useState<string | null>(null);
  const shownHex = hexText ?? value ?? '';
  const isHexInvalid =
    hexText !== null && hexText !== '' && !isValidHex(hexText);

  const choose = (color: string | null) => {
    setHexText(null);
    onChange(color);
  };

  return (
    // Never shrunk by the form's column: a squeezed swatch grid let the field
    // below cover its last row on a 375px-wide phone.
    <View className={formSkinClass} style={{ gap: 16, flexShrink: 0 }}>
      <View
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(auto-fill, minmax(${SWATCH_SIZE + 8}px, 1fr))`,
          justifyItems: 'center',
          gap: '12px 0',
        }}
      >
        {allowDefault && (
          <Swatch
            label={t('Default color')}
            color={theme.noteTagBackground}
            isSelected={value === null}
            onPress={() => choose(null)}
          />
        )}
        {TAG_COLORS.map(color => (
          <Swatch
            key={color}
            label={color}
            color={color}
            isSelected={value?.toUpperCase() === color}
            onPress={() => choose(color)}
          />
        ))}
      </View>
      <View style={{ gap: 6 }}>
        <Input
          aria-label={t('Hex color')}
          placeholder="#RRGGBB"
          value={shownHex}
          aria-invalid={isHexInvalid || undefined}
          onChangeValue={text => {
            const next = text.trim();
            setHexText(next);
            if (isValidHex(next)) {
              onChange(next);
            }
          }}
        />
        {isHexInvalid && (
          <Text style={{ color: theme.errorText, fontSize: 13.5 }}>
            <Trans>Use a six-digit hex color, like #690CB0.</Trans>
          </Text>
        )}
      </View>
    </View>
  );
}

function Swatch({
  label,
  color,
  isSelected,
  onPress,
}: {
  label: string;
  color: string;
  isSelected: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      variant="bare"
      aria-label={label}
      aria-pressed={isSelected}
      onPress={onPress}
      style={({ isPressed }) => ({
        width: SWATCH_SIZE,
        height: SWATCH_SIZE,
        minWidth: SWATCH_SIZE,
        padding: 0,
        borderRadius: 999,
        color: '#ffffff',
        backgroundColor: color,
        opacity: isPressed ? 0.8 : 1,
      })}
    >
      {isSelected && <LineIcon name="check" size={22} weight={3} />}
    </Button>
  );
}

function isValidHex(text: string) {
  return text !== '' && isValidTagColor(text);
}
