import React from 'react';
import type { ReactNode } from 'react';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { View, viewStyles } from '@actual-app/components/view';
import { css, cx } from '@emotion/css';

import { Band } from '#components/kit/Band';
import { HeadSearch } from '#components/kit/HeadSearch';
import { KIT_CLASS, kitChrome } from '#components/kit/KitStyle';
import { PlaceHead } from '#components/kit/PlaceHead';
import { MobilePageHeader, Page } from '#components/Page';
import { usePlace } from '#hooks/usePlace';

type ToolPageProps = {
  title: string;
  search?: {
    /** What it looks through, for whoever does not see the page. */
    label: string;
    value: string;
    onSearch: (text: string) => void;
  };
  /** Marks at the end of the name's line. */
  actions?: ReactNode;
  /** In place of the way back a phone's bar has by itself. */
  leftContent?: ReactNode;
  children: ReactNode;
};

/**
 * The frame of the pages under "Mais": a name, a search and what can be added,
 * on the colour they share, over a list that scrolls by itself.
 */
export function ToolPage({
  title,
  search,
  actions,
  leftContent,
  children,
}: ToolPageProps) {
  const { isNarrowWidth } = useResponsive();
  const place = usePlace() ?? 'more';

  if (isNarrowWidth) {
    return (
      <Page
        header={
          <MobilePageHeader
            title={title}
            leftContent={leftContent}
            rightContent={actions}
          />
        }
        padding={0}
        style={{ backgroundColor: kitChrome.canvas }}
      >
        <View
          className={KIT_CLASS}
          style={{ flex: 1, color: 'var(--dfl-text)' }}
        >
          <PlaceHead place={place} title={title}>
            {search && <HeadSearch {...search} />}
          </PlaceHead>
          {children}
        </View>
      </Page>
    );
  }

  return (
    <main
      className={cx(
        viewStyles,
        KIT_CLASS,
        css({
          flex: 1,
          minHeight: 0,
          padding: '4px 24px 0',
          backgroundColor: 'var(--dfl-canvas)',
          color: 'var(--dfl-text)',
        }),
      )}
    >
      <Band
        place={place}
        lead={
          <h1
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 650,
              letterSpacing: -0.2,
            }}
          >
            {title}
          </h1>
        }
      >
        {search && (
          <View style={{ width: 250, marginRight: 6 }}>
            <HeadSearch {...search} />
          </View>
        )}
        {actions}
      </Band>
      {children}
    </main>
  );
}
