import React, { useState } from 'react';
import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Input } from '@actual-app/components/input';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { LineIcon } from './LineIcon';

const fieldClass = css({
  flex: 1,
  minWidth: 0,
  height: '100%',
  padding: 0,
  fontSize: 16.5,
  '&, &[data-focused], &[data-hovered]': {
    border: 0,
    boxShadow: 'none',
    backgroundColor: 'transparent',
    color: 'inherit',
  },
  '&::placeholder, &[data-focused]::placeholder': {
    color: 'rgba(255, 255, 255, 0.82)',
  },
});

/** A search on a place's colour. */
export function HeadSearch({
  label,
  value,
  hasFocus = false,
  inputRef,
  onSearch,
}: {
  /** What it searches, for whoever does not see where it is. */
  label: string;
  /** For a page that keeps the text itself. */
  value?: string;
  /** Opened by a press, it is ready to be written in. */
  hasFocus?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  onSearch: (text: string) => void;
}) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState('');
  const text = value ?? typed;
  const change = (next: string) => {
    setTyped(next);
    onSearch(next);
  };

  return (
    <View
      role="search"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        height: 48,
        padding: '0 6px 0 16px',
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.17)',
      }}
    >
      <LineIcon name="search" size={21} weight={2.3} />
      <Input
        ref={inputRef}
        aria-label={label}
        value={text}
        placeholder={t('Buscar')}
        autoFocus={hasFocus}
        enterKeyHint="search"
        onEscape={() => change('')}
        onChangeValue={change}
        className={fieldClass}
      />
      {text && (
        <Button
          variant="bare"
          aria-label={t('Clear search term')}
          onPress={() => change('')}
          className={css({
            width: 40,
            height: 40,
            padding: 0,
            borderRadius: 999,
            '&, &[data-hovered], &[data-pressed]': { color: 'inherit' },
          })}
        >
          <LineIcon name="close" size={20} weight={2.4} />
        </Button>
      )}
    </View>
  );
}
