import React from 'react';
import type { ReactNode } from 'react';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View, viewStyles } from '@actual-app/components/view';
import { css, cx } from '@emotion/css';

import { useSyncAndDownloadMutation } from '#accounts/mutations';
import { shellLayout } from '#components/appshell/shellTheme';
import { MOBILE_NAV_SPACER } from '#components/mobile/MobileNavTabs';
import { MobilePrivacyToggle } from '#components/mobile/MobilePrivacyToggle';
import { PullToRefresh } from '#components/mobile/PullToRefresh';
import {
  mobileHeaderIconButtonStyle,
  MobilePageHeader,
  Page,
} from '#components/Page';
import { useRegionalFormatKey } from '#components/v2lab/LabStyle';

import { KIT_CLASS, kitChrome, KitStyle } from './KitStyle';

type KitPageProps = {
  title: string;
  /** One line under the title, on the desktop. */
  subtitle?: ReactNode;
  /** Controls beside the title: under it on a phone, where the bar is full. */
  actions?: ReactNode;
  /** Replaces the product's mark at the start of the phone's bar. */
  leading?: ReactNode;
  children: ReactNode;
};

/**
 * The frame every current screen shares: the phone's bar and safe areas, the
 * desktop's centred column and heading, one ground and one set of tokens.
 */
export function KitPage({
  title,
  subtitle,
  actions,
  leading,
  children,
}: KitPageProps) {
  const { isNarrowWidth } = useResponsive();
  // Redrawn whole when the file's number format or currency changes.
  const regionalFormat = useRegionalFormatKey();
  const syncAndDownload = useSyncAndDownloadMutation();
  // The pull ends at once and the reading goes on: it has a notice of its own,
  // and holding the page down for the banks to answer would hold the reader.
  const readBanks = async () => syncAndDownload.mutate({});

  if (isNarrowWidth) {
    return (
      <Page
        header={
          <MobilePageHeader
            title={title}
            leftContent={leading}
            // Drawn in the shell's slot, outside this page's class: painted
            // with the scope's literals rather than its tokens.
            style={{
              backgroundColor: kitChrome.canvas,
              borderBottom: `1px solid ${kitChrome.line}`,
            }}
            ink={kitChrome.ink}
            rightContent={
              <MobilePrivacyToggle
                style={mobileHeaderIconButtonStyle}
                accent={kitChrome.accent}
              />
            }
          />
        }
        padding={0}
        style={{ backgroundColor: kitChrome.canvas }}
      >
        <PullToRefresh onRefresh={readBanks}>
          <View
            key={regionalFormat}
            className={KIT_CLASS}
            style={{
              width: '100%',
              flexShrink: 0,
              gap: 'var(--kit-gap)',
              padding: '14px 16px',
              // The bar is fixed over the page: clear it, and the home indicator.
              paddingBottom: `calc(${MOBILE_NAV_SPACER} + 20px)`,
              backgroundColor: 'var(--dfl-canvas)',
              color: 'var(--dfl-text)',
            }}
          >
            <KitStyle />
            {actions}
            {children}
          </View>
        </PullToRefresh>
      </Page>
    );
  }

  return (
    <main
      key={regionalFormat}
      className={cx(
        viewStyles,
        KIT_CLASS,
        css({
          flex: '1 0 auto',
          backgroundColor: 'var(--dfl-canvas)',
          color: 'var(--dfl-text)',
        }),
      )}
    >
      <KitStyle />
      <View
        style={{
          width: '100%',
          maxWidth: shellLayout.maxContentWidth,
          alignSelf: 'center',
          flexShrink: 0,
          gap: 18,
          padding: `26px ${shellLayout.desktopGutter}px 48px`,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 16,
            minHeight: 40,
          }}
        >
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <h1
              style={{
                margin: 0,
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: -0.4,
                lineHeight: 1.2,
              }}
            >
              {title}
            </h1>
            {subtitle && (
              <Text style={{ fontSize: 13.5, color: 'var(--dfl-text-2)' }}>
                {subtitle}
              </Text>
            )}
          </View>
          {actions}
        </View>
        {children}
      </View>
    </main>
  );
}

/**
 * Two independent columns on the desktop, one after the other on a phone. Each
 * stacks at its own rhythm, so a tall card never opens a hole beside a short
 * one.
 */
export function KitColumns({
  left,
  right,
  weights = [7, 5],
}: {
  left: ReactNode;
  right: ReactNode;
  weights?: [number, number];
}) {
  const { isNarrowWidth } = useResponsive();
  if (isNarrowWidth) {
    return (
      <>
        {left}
        {right}
      </>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 18 }}>
      {[left, right].map((column, index) => (
        <View
          // Two fixed slots: the position is the identity.
          key={index === 0 ? 'left' : 'right'}
          style={{ flex: `${weights[index]} 1 0`, minWidth: 0, gap: 18 }}
        >
          {column}
        </View>
      ))}
    </View>
  );
}
