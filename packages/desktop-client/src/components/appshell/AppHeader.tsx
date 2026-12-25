import React from 'react';

import { View } from '@actual-app/components/view';

import { ShellHeaderActions, ShellRouteControls } from '#components/Titlebar';

import { shellColors, shellLayout } from './shellTheme';

/**
 * The strip above every page of the desktop: the way back, where there is one,
 * and the few marks that belong to the app rather than to a page. Which app
 * this is, the rail beside it says already.
 */
export function AppHeader() {
  return (
    <View
      style={{
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        height: shellLayout.headerHeight,
        padding: '0 24px',
        backgroundColor: shellColors.canvas,
        // Electron: the empty parts of the header drag the window; every
        // control inside opts back out (the Button primitive already does).
        WebkitAppRegion: 'drag',
        '& button, & a, & input': { WebkitAppRegion: 'no-drag' },
      }}
    >
      <ShellRouteControls />
      <View style={{ flex: 1 }} />
      <ShellHeaderActions />
    </View>
  );
}
