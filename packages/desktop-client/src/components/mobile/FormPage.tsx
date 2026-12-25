import React from 'react';
import type { ReactNode } from 'react';
import { Trans } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { KIT_CLASS } from '#components/kit/KitStyle';
import { PlaceHead } from '#components/kit/PlaceHead';
import type { PlaceId } from '#components/kit/places';
import { MobilePageHeader, Page } from '#components/Page';
import { usePlace } from '#hooks/usePlace';

import { MobileBackButton } from './MobileBackButton';

type FormPageProps = {
  /** What is being written: its own name, once it has one. */
  title: string;
  onBack: () => void;
  /** On the colour, under the bar: the figure or the drawing it is about. */
  head?: ReactNode;
  /** Left out where there is nothing to keep. */
  onSave?: () => void;
  saveLabel?: ReactNode;
  isSaveDisabled?: boolean;
  children: ReactNode;
};

/**
 * The frame of the phone's forms: what is being written on the colour at the
 * top, a line for each field under it, and one button that keeps them.
 */
export function FormPage({
  title,
  onBack,
  head,
  onSave,
  saveLabel,
  isSaveDisabled = false,
  children,
}: FormPageProps) {
  const place: PlaceId = usePlace() ?? 'more';
  return (
    <Page
      header={
        <MobilePageHeader
          title={title}
          leftContent={<MobileBackButton onPress={onBack} />}
        />
      }
      footer={
        onSave && (
          <FormFoot
            onSave={onSave}
            label={saveLabel}
            isDisabled={isSaveDisabled}
          />
        )
      }
      padding={0}
    >
      <View
        className={KIT_CLASS}
        // The page scrolls; a form never squeezes its lines to fit.
        style={{ flexShrink: 0, paddingBottom: 24, color: 'var(--dfl-text)' }}
      >
        <PlaceHead place={place} title={title}>
          {head}
        </PlaceHead>
        <View style={{ flexShrink: 0, height: 10 }} />
        {children}
      </View>
    </Page>
  );
}

/** The one button that keeps what was written, under the thumb. */
export function FormFoot({
  onSave,
  label = <Trans>Save</Trans>,
  isDisabled = false,
}: {
  onSave: () => void;
  label?: ReactNode;
  isDisabled?: boolean;
}) {
  return (
    <View
      style={{
        flexShrink: 0,
        padding: `10px ${styles.mobileEditingPadding}px calc(10px + env(safe-area-inset-bottom))`,
        backgroundColor: theme.mobilePageBackground,
        '& button': { minHeight: 52, borderRadius: 999, fontSize: 16 },
        '& button[data-disabled]': {
          color: theme.pageTextSubdued,
          backgroundColor: theme.pillBackground,
          borderColor: 'transparent',
        },
      }}
    >
      <Button variant="primary" isDisabled={isDisabled} onPress={onSave}>
        {label}
      </Button>
    </View>
  );
}

/** In place of a form, while its subject is on its way or when it is gone. */
export function FormPageNote({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        padding: '40px 20px',
        textAlign: 'center',
        fontSize: 15.5,
        color: 'var(--dfl-text-2)',
      }}
    >
      {children}
    </Text>
  );
}
