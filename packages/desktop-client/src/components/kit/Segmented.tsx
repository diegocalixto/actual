import React from 'react';

import { Button } from '@actual-app/components/button';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

type SegmentedProps<Id extends string> = {
  label: string;
  options: ReadonlyArray<{ id: Id; label: string }>;
  value: Id;
  onChange: (id: Id) => void;
};

/** Two or three ways of looking at the same thing. */
export function Segmented<Id extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<Id>) {
  return (
    <View
      role="group"
      aria-label={label}
      style={{
        flexDirection: 'row',
        flexShrink: 0,
        padding: 3,
        borderRadius: 999,
        backgroundColor: 'rgba(150, 180, 215, 0.08)',
      }}
    >
      {options.map(option => {
        const isActive = option.id === value;
        return (
          <Button
            key={option.id}
            variant="bare"
            aria-pressed={isActive}
            onPress={() => onChange(option.id)}
            className={css({
              flex: 1,
              minHeight: 34,
              padding: '0 16px',
              borderRadius: 999,
              border: 0,
              fontSize: 13.5,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              color: isActive ? 'var(--dfl-text)' : 'var(--dfl-text-2)',
              backgroundColor: isActive ? '#1c2735' : 'transparent',
              boxShadow: isActive ? '0 1px 3px rgba(0, 0, 0, 0.45)' : 'none',
              '&[data-hovered]': {
                color: 'var(--dfl-text)',
                backgroundColor: isActive ? '#1c2735' : 'transparent',
              },
            })}
          >
            {option.label}
          </Button>
        );
      })}
    </View>
  );
}
