import React, { createContext, useContext, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useInRouterContext } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { styles } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { HeaderLeading } from '#components/appshell/HeaderLeading';
import { shellColors } from '#components/appshell/shellTheme';
import { PLACE_COLORS } from '#components/kit/places';
import type { PlaceId } from '#components/kit/places';
import { usePlace } from '#hooks/usePlace';

const HEADER_HEIGHT = 50;

// The app opts into `viewport-fit=cover` and ships `display: standalone`, so on
// an iPhone the web content is laid out *under* the status bar and the Dynamic
// Island. Reserve that strip above the header's useful height rather than
// inside it: the padding pushes the title row down, and the matching extra
// height keeps that row exactly HEADER_HEIGHT tall. Both terms collapse to the
// current layout wherever the inset resolves to 0 (desktop, Android, a plain
// Safari tab).
const SAFE_AREA_TOP = 'env(safe-area-inset-top, 0px)';
const HEADER_BOX_HEIGHT = `calc(${HEADER_HEIGHT}px + ${SAFE_AREA_TOP})`;

type PageHeaderProps = {
  title: ReactNode;
  style?: CSSProperties;
};

export function PageHeader({ title, style }: PageHeaderProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'center',
        marginLeft: 20,
        ...style,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          fontSize: 25,
          fontWeight: 500,
        }}
      >
        {typeof title === 'string' ? <Text>{title}</Text> : title}
      </View>
    </View>
  );
}

type MobilePageHeaderProps = {
  title: ReactNode;
  style?: CSSProperties;
  leftContent?: ReactNode;
  rightContent?: ReactNode;
};

/**
 * The phone's bar: the way back, where one is, and what can be done here, in
 * the colour of the place the page belongs to.
 */
export function MobilePageHeader(props: MobilePageHeaderProps) {
  // Outside the router there is no place to tell: tests, the file manager.
  return useInRouterContext() ? (
    <PlacedHeader {...props} />
  ) : (
    <HeaderBar {...props} place={null} />
  );
}

function PlacedHeader(props: MobilePageHeaderProps) {
  return <HeaderBar {...props} place={usePlace()} />;
}

function HeaderBar({
  title,
  style,
  leftContent,
  rightContent,
  place,
}: MobilePageHeaderProps & { place: PlaceId | null }) {
  return (
    <View
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        flexShrink: 0,
        gap: 2,
        height: HEADER_BOX_HEIGHT,
        padding: `${SAFE_AREA_TOP} 6px 0`,
        backgroundColor: place ? PLACE_COLORS[place].top : shellColors.canvas,
        '& *': {
          color: place ? '#ffffff' : shellColors.textPrimary,
        },
        '& button[data-pressed]': {
          backgroundColor: place
            ? 'rgba(255, 255, 255, 0.16)'
            : shellColors.surfaceSunken,
        },
        ...style,
      }}
    >
      {/* Pages that bring their own leading control keep it. */}
      {leftContent ?? <HeaderLeading />}
      <h1
        style={{
          display: 'flex',
          flex: 1,
          minWidth: 0,
          alignItems: 'center',
          fontSize: 18,
          fontWeight: 650,
          letterSpacing: -0.2,
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          margin: 0,
          padding: 0,
        }}
      >
        {title}
      </h1>
      <View style={{ flexShrink: 0, flexDirection: 'row' }}>
        {rightContent}
      </View>
    </View>
  );
}

// On mobile the page header element stays mounted while navigating between
// pages so its background doesn't flash while the next page renders. Pages
// render their header into a single persistent `<MobilePageHeaderSlot />`
// (rendered by the app shell) through a portal. Without a provider (e.g. in
// tests or storybook) the header is rendered inline instead.
const MobilePageHeaderSlotContext = createContext<HTMLElement | null>(null);
const MobilePageHeaderSlotRefContext = createContext<
  ((element: HTMLElement | null) => void) | null
>(null);

export function MobilePageHeaderProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  return (
    <MobilePageHeaderSlotRefContext.Provider value={setSlot}>
      <MobilePageHeaderSlotContext.Provider value={slot}>
        {children}
      </MobilePageHeaderSlotContext.Provider>
    </MobilePageHeaderSlotRefContext.Provider>
  );
}

type MobilePageHeaderSlotProps = {
  style?: CSSProperties;
};

export function MobilePageHeaderSlot({ style }: MobilePageHeaderSlotProps) {
  const slotRef = useContext(MobilePageHeaderSlotRefContext);
  return (
    <View
      ref={slotRef ?? undefined}
      style={{
        flexShrink: 0,
        minHeight: HEADER_BOX_HEIGHT,
        backgroundColor: shellColors.canvas,
        ...style,
      }}
    />
  );
}

type PageProps = {
  header: ReactNode;
  style?: CSSProperties;
  padding?: number;
  children: ReactNode;
  footer?: ReactNode;
};

export function Page({ header, style, padding, children, footer }: PageProps) {
  const { isNarrowWidth } = useResponsive();
  const mobileHeaderSlot = useContext(MobilePageHeaderSlotContext);
  const childrenPadding = padding != null ? padding : isNarrowWidth ? 10 : 20;

  const headerToRender =
    typeof header === 'string' ? (
      isNarrowWidth ? (
        <MobilePageHeader title={header} />
      ) : (
        <PageHeader title={header} />
      )
    ) : (
      header
    );

  const main = (
    <View
      role="main"
      style={{
        flex: 1,
        overflowY: isNarrowWidth ? 'auto' : undefined,
        padding: `0 ${childrenPadding}px`,
      }}
    >
      {children}
    </View>
  );

  if (isNarrowWidth) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.mobilePageBackground,
          ...style,
        }}
      >
        {mobileHeaderSlot
          ? createPortal(headerToRender, mobileHeaderSlot)
          : headerToRender}
        {main}
        {footer}
      </View>
    );
  }

  return (
    <View
      style={{
        ...styles.page,
        flex: 1,
        backgroundColor: theme.pageBackground,
        ...style,
      }}
    >
      {headerToRender}
      {main}
      {footer}
    </View>
  );
}
