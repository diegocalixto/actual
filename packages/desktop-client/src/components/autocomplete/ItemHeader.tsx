import React from 'react';
import type { CSSProperties } from 'react';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { theme } from '@actual-app/components/theme';

type ItemHeaderProps = {
  title: string;
  style?: CSSProperties;
  type?: string;
};

export function ItemHeader({ title, style, type, ...props }: ItemHeaderProps) {
  const { isNarrowWidth } = useResponsive();

  return (
    <div
      style={{
        color: theme.menuAutoCompleteTextHeader,
        fontWeight: 600,
        padding: isNarrowWidth ? '16px 6px 6px' : '8px 9px 4px',
        ...(isNarrowWidth && { fontSize: 14 }),
        ...style,
      }}
      data-testid={`${title}-${type}-item-group`}
      {...props}
    >
      {title}
    </div>
  );
}
