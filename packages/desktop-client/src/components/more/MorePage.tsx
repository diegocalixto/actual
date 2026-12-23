import React from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useMoreGroups } from '#components/appshell/navigation';
import { Card } from '#components/kit/Card';
import { IconTile } from '#components/kit/IconTile';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { ListRow } from '#components/kit/ListRow';
import { useNavigate } from '#hooks/useNavigate';

/**
 * Mais: everything that is not for every day, said in words.
 *
 * It was a menu of ten names side by side, half of them the app's own jargon.
 * Here each says what it is for, and the ones the autopilot made unnecessary
 * sit last, under "Avançado".
 */
export function MorePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const groups = useMoreGroups();

  const cards = groups.map(
    (group): ReactNode => (
      <Card key={group.id} title={group.label}>
        {group.items.map(item => (
          <ListRow
            key={item.id}
            leading={<IconTile Icon={item.Icon} hue={group.hue} />}
            title={item.label}
            subtitle={item.description}
            onPress={() => void navigate(item.to)}
          />
        ))}
      </Card>
    ),
  );
  const half = Math.ceil(cards.length / 2);

  return (
    <KitPage title={t('Mais')} subtitle={t('O que não é do dia a dia')}>
      <KitColumns
        weights={[1, 1]}
        left={cards.slice(0, half)}
        right={cards.slice(half)}
      />
    </KitPage>
  );
}
