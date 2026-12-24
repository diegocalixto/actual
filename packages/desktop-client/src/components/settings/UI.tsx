import React, { useState } from 'react';
import type { ReactNode } from 'react';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import type { CSSProperties } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Card } from '#components/kit/Card';
import { IconTile } from '#components/kit/IconTile';
import { ListRow } from '#components/kit/ListRow';
import type { Look } from '#components/kit/looks';

type SettingProps = {
  /** The control: what is chosen, or the button that does it. */
  primaryAction?: ReactNode;
  style?: CSSProperties;
  /** What it does, where the control alone would not say. */
  children?: ReactNode;
};

export const Setting = ({ primaryAction, style, children }: SettingProps) => (
  <View style={{ width: '100%', alignItems: 'flex-start', gap: 12, ...style }}>
    {children && (
      <View
        style={{
          gap: 10,
          fontSize: 14.5,
          lineHeight: 1.5,
          color: 'var(--dfl-text-2)',
        }}
      >
        {children}
      </View>
    )}
    {primaryAction}
  </View>
);

/** Settings of one kind, behind their drawing and their name. */
export function SettingGroup({
  look,
  title,
  isOpenAtFirst = false,
  'data-testid': testId,
  children,
}: {
  look: Look;
  title: string;
  isOpenAtFirst?: boolean;
  'data-testid'?: string;
  children: ReactNode;
}) {
  const { isNarrowWidth } = useResponsive();
  const [isOpen, setIsOpen] = useState(isOpenAtFirst);
  return (
    <Card>
      <View data-testid={testId}>
        <ListRow
          leading={<IconTile look={look} />}
          title={title}
          isExpanded={isOpen}
          onPress={() => setIsOpen(!isOpen)}
        />
      </View>
      {isOpen && (
        <View
          style={{
            gap: 30,
            padding: isNarrowWidth ? '14px 4px 18px' : '14px 14px 20px 76px',
          }}
        >
          {children}
        </View>
      )}
    </Card>
  );
}

export function Column({
  title,
  children,
  style,
}: {
  title: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <View
      style={{
        alignItems: 'flex-start',
        flexGrow: 1,
        gap: '0.5em',
        width: '100%',
        ...style,
      }}
    >
      <Text style={{ fontWeight: 500 }}>{title}</Text>
      <View style={{ alignItems: 'flex-start', gap: '1em', width: '100%' }}>
        {children}
      </View>
    </View>
  );
}
