import React, { useEffect, useState } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import { Trans, useTranslation } from 'react-i18next';
import { Route, Routes, useLocation } from 'react-router';

import { Button } from '@actual-app/components/button';
import { SvgArrowLeft } from '@actual-app/components/icons/v1';
import { SvgAlertTriangle } from '@actual-app/components/icons/v2';
import { SpaceBetween } from '@actual-app/components/space-between';
import type { CSSProperties } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { Tooltip } from '@actual-app/components/tooltip';
import { View } from '@actual-app/components/view';
import { listen } from '@actual-app/core/platform/client/connection';
import { isDevelopmentEnvironment } from '@actual-app/core/shared/environment';

import { sync } from '#app/appSlice';
import { LineIcon } from '#components/kit/LineIcon';
import { SharedArrayBufferWarning } from '#components/SharedArrayBufferWarning';
import { useGlobalPref } from '#hooks/useGlobalPref';
import { useIsTestEnv } from '#hooks/useIsTestEnv';
import { useMetadataPref } from '#hooks/useMetadataPref';
import { useNavigate } from '#hooks/useNavigate';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { useDispatch, useSelector } from '#redux';

import { AccountSyncCheck } from './accounts/AccountSyncCheck';
import { MonthCountSelector } from './budget/MonthCountSelector';
import { HelpMenu } from './HelpMenu';
import { LoggedInUser } from './LoggedInUser';
import { useServerURL } from './ServerContext';
import { ThemeSelector } from './ThemeSelector';

type PrivacyButtonProps = {
  style?: CSSProperties;
};

function PrivacyButton({ style }: PrivacyButtonProps) {
  const { t } = useTranslation();
  const [isPrivacyEnabledPref, setPrivacyEnabledPref] =
    useSyncedPref('isPrivacyEnabled');
  const isPrivacyEnabled = String(isPrivacyEnabledPref) === 'true';

  useHotkeys(
    'shift+ctrl+p, shift+cmd+p, shift+meta+p',
    () => {
      setPrivacyEnabledPref(String(!isPrivacyEnabled));
    },
    {
      preventDefault: true,
      scopes: ['app'],
    },
    [setPrivacyEnabledPref, isPrivacyEnabled],
  );

  return (
    <Tooltip
      placement="bottom end"
      content={
        isPrivacyEnabled ? (
          <Trans>Disable privacy mode</Trans>
        ) : (
          <Trans>Enable privacy mode</Trans>
        )
      }
    >
      <Button
        variant="bare"
        aria-label={
          isPrivacyEnabled
            ? t('Disable privacy mode')
            : t('Enable privacy mode')
        }
        onPress={() => setPrivacyEnabledPref(String(!isPrivacyEnabled))}
        style={style}
      >
        <LineIcon name={isPrivacyEnabled ? 'eyeOff' : 'eye'} size={21} />
      </Button>
    </Tooltip>
  );
}

type SyncProblem = 'local' | 'disabled' | 'error';

/**
 * Saving to the server is the app's own business and needs no button: this is
 * here only while it is not working, to say why and to try again.
 */
function ServerSyncButton() {
  const { t } = useTranslation();
  const [cloudFileId] = useMetadataPref('cloudFileId');
  const dispatch = useDispatch();
  const isServerAway = useSelector(state => state.app.isServerAway);
  const [syncProblem, setSyncProblem] = useState<SyncProblem | null>(null);
  const problem = isServerAway ? 'offline' : syncProblem;

  useEffect(
    () =>
      listen('sync-event', event => {
        if (event.type === 'start') {
          setSyncProblem(null);
        } else if (event.type === 'error' && event.subtype !== 'network') {
          // Something went wrong, or this is a file no server knows about.
          setSyncProblem(cloudFileId ? 'error' : 'local');
        } else if (event.type === 'success') {
          setSyncProblem(event.syncDisabled ? 'disabled' : null);
        }
      }),
    [cloudFileId],
  );

  const onSync = () => dispatch(sync());

  useHotkeys(
    'ctrl+s, cmd+s, meta+s',
    onSync,
    {
      enableOnFormTags: true,
      preventDefault: true,
      scopes: ['app'],
    },
    [onSync],
  );

  if (problem === null) {
    return null;
  }

  return (
    <Tooltip
      placement="bottom end"
      content={
        problem === 'error' ? (
          <Trans>Sync error — click to retry</Trans>
        ) : problem === 'offline' ? (
          <Trans>Offline — will sync when reconnected</Trans>
        ) : problem === 'local' ? (
          <Trans>Local file, not connected to a server</Trans>
        ) : (
          <Trans>Syncing disabled for this file</Trans>
        )
      }
    >
      <Button
        variant="bare"
        aria-label={t('Server Sync')}
        onPress={onSync}
        isDisabled={problem === 'offline'}
        style={{
          color:
            problem === 'error'
              ? theme.errorText
              : theme.buttonBareDisabledText,
        }}
      >
        {problem === 'offline' ? (
          <LineIcon name="cloudOff" size={21} />
        ) : (
          <SvgAlertTriangle width={17} height={17} />
        )}
      </Button>
    </Tooltip>
  );
}

function BudgetTitlebar() {
  const [maxMonths, setMaxMonthsPref] = useGlobalPref('maxMonths');

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <MonthCountSelector
        maxMonths={maxMonths || 1}
        onChange={value => setMaxMonthsPref(value)}
      />
    </View>
  );
}

/**
 * The route-specific controls the shell header carries on the left.
 *
 * These used to live inside `Titlebar`, a 36px strip floated over the top of
 * the scrolling content. The strip is gone — the V2 shell has a real header —
 * but the controls themselves are unchanged functionality and simply moved
 * into it.
 */
export function ShellRouteControls() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <Routes>
      <Route
        path="*"
        element={
          location.state?.goBack ? (
            <Button variant="bare" onPress={() => navigate(-1)}>
              <SvgArrowLeft width={10} height={10} style={{ marginRight: 5 }} />{' '}
              <Trans>Back</Trans>
            </Button>
          ) : null
        }
      />

      <Route path="/accounts/:id" element={<AccountSyncCheck />} />

      <Route path="/budget" element={<BudgetTitlebar />} />
    </Routes>
  );
}

/** The utility cluster the shell header carries on the right. */
export function ShellHeaderActions() {
  const serverURL = useServerURL();
  const isTestEnv = useIsTestEnv();

  return (
    <SpaceBetween gap={10}>
      {isDevelopmentEnvironment() && !isTestEnv && <ThemeSelector />}
      <PrivacyButton />
      {serverURL ? <ServerSyncButton /> : null}
      <SharedArrayBufferWarning />
      <LoggedInUser isCompact />
      <HelpMenu />
    </SpaceBetween>
  );
}
