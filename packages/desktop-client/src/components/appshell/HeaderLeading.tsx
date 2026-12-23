import React from 'react';
import { Trans } from 'react-i18next';
import { useInRouterContext, useLocation } from 'react-router';

import { View } from '@actual-app/components/view';

import { useNavigate } from '#hooks/useNavigate';

import { BackButton } from './BackButton';
import { BrandMark } from './BrandMark';
import { isBehindMore } from './navigation';

/**
 * What opens the phone's header when the page brings nothing of its own: the
 * product's mark on the main destinations, and the way back to "Mais" on the
 * pages it leads to. An installed app has no browser button to go back with.
 */
export function HeaderLeading() {
  return useInRouterContext() ? <ForThisPage /> : <Mark />;
}

function ForThisPage() {
  const { pathname } = useLocation();
  return isBehindMore(pathname) ? <BackToMore /> : <Mark />;
}

function Mark() {
  return (
    <View style={{ paddingLeft: 14 }}>
      <BrandMark size={26} />
    </View>
  );
}

function BackToMore() {
  const navigate = useNavigate();
  return (
    <BackButton onPress={() => void navigate('/more')}>
      <Trans>Mais</Trans>
    </BackButton>
  );
}
