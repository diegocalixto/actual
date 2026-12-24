import React from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { View, viewStyles } from '@actual-app/components/view';
import { css, cx } from '@emotion/css';

import { useSyncAndDownloadMutation } from '#accounts/mutations';
import { PAGE_FOOT, shellLayout } from '#components/appshell/shellTheme';
import { MobilePrivacyToggle } from '#components/mobile/MobilePrivacyToggle';
import { PullToRefresh } from '#components/mobile/PullToRefresh';
import { MobilePageHeader, Page } from '#components/Page';
import { useRegionalFormatKey } from '#components/v2lab/LabStyle';
import { useNavigate } from '#hooks/useNavigate';

import { KIT_CLASS, kitChrome } from './KitStyle';
import { IconButton, PlaceHead } from './PlaceHead';
import { PLACE_COLORS } from './places';
import type { PlaceId } from './places';

type KitPageProps = {
  title: string;
  /** Whose colour the page takes; Início has none. */
  place: PlaceId | null;
  /** On the colour, under the title: the figure the screen is about. */
  head?: ReactNode;
  /** Beside it on the desktop, under it on a phone. */
  headAside?: ReactNode;
  /** Marks in the phone's bar, before the eye. */
  actions?: ReactNode;
  children: ReactNode;
};

/**
 * The frame every current screen shares: the phone's bar and safe areas, the
 * desktop's centred column, the coloured top, one ground and one set of tokens.
 */
export function KitPage({
  title,
  place,
  head,
  headAside,
  actions,
  children,
}: KitPageProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const navigate = useNavigate();
  // Redrawn whole when the file's number format or currency changes.
  const regionalFormat = useRegionalFormatKey();
  const syncAndDownload = useSyncAndDownloadMutation();
  // The pull ends at once and the reading goes on: it has a notice of its own,
  // and holding the page down for the banks to answer would hold the reader.
  const readBanks = async () => syncAndDownload.mutate({});
  const top = place && (
    <PlaceHead place={place} title={title} aside={headAside}>
      {head}
    </PlaceHead>
  );

  if (isNarrowWidth) {
    const barColor = place ? PLACE_COLORS[place].top : kitChrome.canvas;
    return (
      <Page
        header={
          <MobilePageHeader
            title={
              place ? title : <span className={spokenOnlyClass}>{title}</span>
            }
            rightContent={
              <>
                {actions}
                <MobilePrivacyToggle />
                {place === null && (
                  <IconButton
                    icon="more"
                    label={t('Mais')}
                    onPress={() => void navigate('/more')}
                  />
                )}
              </>
            }
          />
        }
        padding={0}
        // Shows above the page while it is pulled down.
        style={{ backgroundColor: barColor }}
      >
        <PullToRefresh
          onRefresh={readBanks}
          style={{
            '& .ptr__children': {
              overflow: 'hidden auto',
              backgroundColor: kitChrome.canvas,
            },
          }}
        >
          <View
            key={regionalFormat}
            className={KIT_CLASS}
            style={{
              width: '100%',
              minHeight: '100%',
              flexShrink: 0,
              backgroundColor: 'var(--dfl-canvas)',
              color: 'var(--dfl-text)',
            }}
          >
            {top}
            <View
              style={{
                flex: '1 0 auto',
                gap: 'var(--kit-gap)',
                padding: place ? '18px 16px' : '0 16px',
                paddingBottom: `calc(${PAGE_FOOT} + ${place ? 28 : 12}px)`,
              }}
            >
              {children}
            </View>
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
      <View
        style={{
          width: '100%',
          maxWidth: shellLayout.maxContentWidth,
          alignSelf: 'center',
          flexShrink: 0,
          gap: 24,
          padding: `24px ${shellLayout.desktopGutter}px 48px`,
        }}
      >
        {top ?? <h1 className={spokenOnlyClass}>{title}</h1>}
        {children}
      </View>
    </main>
  );
}

/** Heard and never seen: the figure at the top of Início needs no title. */
const spokenOnlyClass = css({
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});

/**
 * Two independent columns on the desktop, one after the other on a phone. Each
 * stacks at its own rhythm, so a tall one never opens a hole beside a short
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
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 32 }}>
      {[left, right].map((column, index) => (
        <View
          // Two fixed slots: the position is the identity.
          key={index === 0 ? 'left' : 'right'}
          style={{ flex: `${weights[index]} 1 0`, minWidth: 0, gap: 24 }}
        >
          {column}
        </View>
      ))}
    </View>
  );
}
