import React, { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { Button } from '@actual-app/components/button';
import { Input } from '@actual-app/components/input';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { tokens } from '@actual-app/components/tokens';
import { View } from '@actual-app/components/view';
import { listen } from '@actual-app/core/platform/client/connection';
import { isElectron } from '@actual-app/core/shared/environment';
import { css } from '@emotion/css';

import { getLatestAppVersion } from '#app/appSlice';
import { forkConfig } from '#app/forkConfig';
import { closeBudget } from '#budgetfiles/budgetfilesSlice';
import { Link } from '#components/common/Link';
import { Checkbox, FormField, FormLabel } from '#components/forms';
import { KitPage } from '#components/kit/KitPage';
import { useServerVersion } from '#components/ServerContext';
import { useFeatureFlag } from '#hooks/useFeatureFlag';
import { useGlobalPref } from '#hooks/useGlobalPref';
import { useMetadataPref } from '#hooks/useMetadataPref';
import { loadPrefs, saveSyncedPrefs } from '#prefs/prefsSlice';
import { useDispatch, useSelector } from '#redux';

import { AuthSettings } from './AuthSettings';
import { Backups } from './Backups';
import { BudgetTypeSettings } from './BudgetTypeSettings';
import { CurrencySettings } from './Currency';
import { EncryptionSettings } from './Encryption';
import { ExperimentalFeatures } from './Experimental';
import { ExportBudget } from './Export';
import { FormatSettings } from './Format';
import { LanguageSettings } from './LanguageSettings';
import { RepairTransactions } from './RepairTransactions';
import { ResetCache, ResetSync } from './Reset';
import { ThemeSettings } from './Themes';
import { Setting, SettingGroup } from './UI';

function About() {
  const version = useServerVersion();
  const versionInfo = useSelector(state => state.app.versionInfo);
  const [notifyWhenUpdateIsAvailable, setNotifyWhenUpdateIsAvailablePref] =
    useGlobalPref('notifyWhenUpdateIsAvailable', () => {
      void dispatch(getLatestAppVersion());
    });
  const dispatch = useDispatch();
  // Upstream's release check is off in this fork (see `forkConfig`), so there
  // is no status to show and no notification to opt out of.
  const showUpdateStatus =
    forkConfig.announceUpstreamReleases && notifyWhenUpdateIsAvailable;

  return (
    <Setting>
      <View
        style={{
          flexDirection: 'column',
          gap: 10,
        }}
        className={css({
          [`@media (min-width: ${tokens.breakpoint_small})`]: {
            display: 'grid',
            gridTemplateRows: '1fr 1fr',
            gridTemplateColumns: '50% 50%',
            columnGap: '2em',
            gridAutoFlow: 'column',
          },
        })}
        data-vrt-mask
      >
        <Text>
          <Trans>
            Client version: {{ version: `v${window.Actual?.ACTUAL_VERSION}` }}
          </Trans>
        </Text>
        <Text>
          <Trans>Server version: {{ version }}</Trans>
        </Text>

        {showUpdateStatus && versionInfo?.isOutdated ? (
          <Link
            variant="external"
            to="https://actualbudget.org/docs/releases"
            linkColor="purple"
          >
            <Trans>New version available: {versionInfo.latestVersion}</Trans>
          </Link>
        ) : (
          <Text style={{ color: theme.noticeText, fontWeight: 600 }}>
            {showUpdateStatus ? <Trans>You're up to date!</Trans> : null}
          </Text>
        )}
        <Text>
          <Link
            variant="external"
            to="https://actualbudget.org/docs/releases"
            linkColor="purple"
          >
            <Trans>Release Notes</Trans>
          </Link>
        </Text>
      </View>
      {forkConfig.announceUpstreamReleases && (
        <View>
          <Text style={{ display: 'flex' }}>
            <Checkbox
              id="settings-notifyWhenUpdateIsAvailable"
              checked={notifyWhenUpdateIsAvailable}
              onChange={e =>
                setNotifyWhenUpdateIsAvailablePref(e.currentTarget.checked)
              }
            />
            <label htmlFor="settings-notifyWhenUpdateIsAvailable">
              <Trans>Display a notification when updates are available</Trans>
            </label>
          </Text>
        </View>
      )}
    </Setting>
  );
}

function IDName({ children }: { children: ReactNode }) {
  return <Text style={{ fontWeight: 500 }}>{children}</Text>;
}

function AdvancedAbout() {
  const [budgetId] = useMetadataPref('id');
  const [groupId] = useMetadataPref('groupId');
  const { t } = useTranslation();

  return (
    <Setting>
      <Text>
        <Trans>
          <strong>IDs</strong> are the names Actual uses to identify your budget
          internally.
        </Trans>
      </Text>
      <Text>
        <Trans>
          <IDName>Budget ID:</IDName> {{ budgetId }}
        </Trans>
      </Text>
      <Text style={{ color: theme.pageText }}>
        <Trans>
          <IDName>Sync ID:</IDName> {{ syncId: groupId || t('(none)') }}
        </Trans>
      </Text>
      {/* low priority todo: eliminate some or all of these, or decide when/if to show them */}
      {/* <Text>
        <IDName>Cloud File ID:</IDName> {prefs.cloudFileId || t('(none)')}
      </Text>
      <Text>
        <IDName>User ID:</IDName> {prefs.userId || t('(none)')}
      </Text> */}
    </Setting>
  );
}

/** The open file: its name, and the way to another one. */
function BudgetFile() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [budgetName, setBudgetName] = useMetadataPref('budgetName');

  return (
    <View
      style={{
        gap: 10,
        flexDirection: 'row',
        alignItems: 'flex-end',
        width: '100%',
      }}
    >
      <FormField style={{ flex: 1 }}>
        <FormLabel title={t('Budget name')} htmlFor="budget-name" />
        <Input
          id="budget-name"
          data-testid="budget-name"
          defaultValue={budgetName}
          onUpdate={name => {
            if (name.trim() !== '' && name !== budgetName) {
              setBudgetName(name.trim());
            }
          }}
        />
      </FormField>
      <Button
        onPress={() => void dispatch(closeBudget())}
        style={{ flexShrink: 0 }}
      >
        <Trans>Switch file</Trans>
      </Button>
    </View>
  );
}

export function Settings() {
  const { t } = useTranslation();
  const { hash } = useLocation();
  const dispatch = useDispatch();
  const isCurrencyExperimentalEnabled = useFeatureFlag('currency');

  useEffect(() => {
    const unlisten = listen('prefs-updated', () => {
      void dispatch(loadPrefs());
    });

    void dispatch(loadPrefs());
    return () => unlisten();
  }, [dispatch]);

  useEffect(() => {
    if (!isCurrencyExperimentalEnabled) {
      void dispatch(saveSyncedPrefs({ prefs: { defaultCurrencyCode: '' } }));
    }
  }, [dispatch, isCurrencyExperimentalEnabled]);

  return (
    <KitPage title={t('Settings')} place="more">
      <View data-testid="settings" style={{ gap: 'var(--kit-gap)' }}>
        {!forkConfig.isAlwaysDark && <ThemeSettings />}
        <SettingGroup
          look={{ glyph: 'calculator', color: '#4f6fa8' }}
          title={t('Números, datas e idioma')}
        >
          <FormatSettings />
          {isCurrencyExperimentalEnabled && <CurrencySettings />}
          <LanguageSettings />
        </SettingGroup>
        <SettingGroup
          look={{ glyph: 'download', color: '#14866b' }}
          title={t('Baixar meus dados')}
        >
          <ExportBudget />
          {isElectron() && <Backups />}
        </SettingGroup>
        <SettingGroup
          look={{ glyph: 'wrench', color: '#5c6b82' }}
          title={t('Avançado')}
          isOpenAtFirst={hash === '#advanced'}
          data-testid="advanced-settings"
        >
          <BudgetFile />
          <BudgetTypeSettings />
          <AuthSettings />
          <EncryptionSettings />
          <About />
          <AdvancedAbout />
          <ResetCache />
          <ResetSync />
          <RepairTransactions />
          <ExperimentalFeatures />
        </SettingGroup>
      </View>
    </KitPage>
  );
}
