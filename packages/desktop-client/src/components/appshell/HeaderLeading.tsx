import React from 'react';
import { useTranslation } from 'react-i18next';
import { useInRouterContext, useLocation } from 'react-router';

import { View } from '@actual-app/components/view';

import { useGoBack } from '#hooks/useGoBack';

import { BackButton } from './BackButton';
import { BrandMark } from './BrandMark';
import { placeOfPage } from './navigation';

/**
 * What opens the phone's header when the page brings nothing of its own: the
 * product's mark on Início, and the way back everywhere else. There is no bar
 * at the foot of the screen, and an installed app has no browser button.
 */
export function HeaderLeading() {
  return useInRouterContext() ? <ForThisPage /> : <Mark />;
}

function ForThisPage() {
  const { pathname } = useLocation();
  const place = placeOfPage(pathname);
  if (place === null) {
    return <Mark />;
  }
  return (
    <GoBack
      parent={place === 'more' && pathname !== '/more' ? '/more' : '/home'}
    />
  );
}

function GoBack({ parent }: { parent: string }) {
  const { t } = useTranslation();
  return <BackButton label={t('Back')} onPress={useGoBack(parent)} />;
}

function Mark() {
  return (
    <View style={{ paddingLeft: 14 }}>
      <BrandMark size={27} />
    </View>
  );
}
