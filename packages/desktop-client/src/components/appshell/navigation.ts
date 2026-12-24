import { useTranslation } from 'react-i18next';

import { LOOK } from '#components/kit/looks';
import type { Look } from '#components/kit/looks';
import { PLACE_COLORS } from '#components/kit/places';
import type { PlaceId } from '#components/kit/places';
import { useIsTestEnv } from '#hooks/useIsTestEnv';
import { useSyncServerStatus } from '#hooks/useSyncServerStatus';

export type NavItem = {
  /** Stable key, also used as the React key. */
  id: string;
  label: string;
  /** An existing route. Nothing here is a placeholder. */
  to: string;
  look: Look;
};

export type PlaceItem = NavItem & { id: PlaceId };

const paint = (id: PlaceId, glyph: Look['glyph']): Look => ({
  glyph,
  color: PLACE_COLORS[id].top,
});

/**
 * The six buttons of Início: where the money went, what the cards owe, what is
 * in each account, what is charged by itself, what just happened and how the
 * months compare. Everything a person opens the app for is one tap away, and a
 * budget, a rule or a payee is not on the list: the app files and reconciles
 * by itself, so those are tools for someone who goes looking.
 */
export function usePlaces(): PlaceItem[] {
  const { t } = useTranslation();

  return [
    {
      id: 'spending',
      label: t('Gastos'),
      to: '/spending',
      look: paint('spending', 'donut'),
    },
    {
      id: 'cards',
      label: t('Cartões'),
      to: '/cards',
      look: paint('cards', 'card'),
    },
    {
      id: 'accounts',
      label: t('Contas'),
      to: '/accounts',
      look: paint('accounts', 'wallet'),
    },
    {
      id: 'subscriptions',
      label: t('Assinaturas'),
      to: '/subscriptions',
      look: paint('subscriptions', 'loop'),
    },
    {
      id: 'entries',
      label: t('Extrato'),
      to: '/accounts/all',
      look: paint('entries', 'receipt'),
    },
    {
      id: 'reports',
      label: t('Relatórios'),
      to: '/reports',
      look: paint('reports', 'bars'),
    },
  ];
}

/** The desktop's rail: Início, its six buttons, and the rest at the foot. */
export function usePrimaryNav(): NavItem[] {
  const { t } = useTranslation();
  const places = usePlaces();

  return [
    {
      id: 'home',
      label: t('Início'),
      to: '/home',
      look: { glyph: 'home', color: '#5a30c2' },
    },
    ...places,
    { id: 'more', label: t('Mais'), to: '/more', look: paint('more', 'grid') },
  ];
}

/** What "Mais" opens: tools, by the name each goes by. */
export function useMoreItems(): NavItem[] {
  const { t } = useTranslation();
  const syncServerStatus = useSyncServerStatus();
  const isTestEnv = useIsTestEnv();
  const isUsingServer = syncServerStatus !== 'no-server' || isTestEnv;

  return [
    {
      id: 'review',
      label: t('Revisar'),
      to: '/review',
      look: { glyph: 'check', color: '#a8620e' },
    },
    {
      id: 'budget',
      label: t('Orçamento'),
      to: '/budget',
      look: { glyph: 'envelope', color: '#23925a' },
    },
    {
      id: 'schedules',
      label: t('Agendamentos'),
      to: '/schedules',
      look: { glyph: 'calendar', color: '#2e7bd1' },
    },
    ...(isUsingServer
      ? [
          {
            id: 'bank-sync',
            label: t('Bancos'),
            to: '/bank-sync',
            look: { ...LOOK.bank, color: '#2a69cc' },
          },
        ]
      : []),
    {
      id: 'payees',
      label: t('Favorecidos'),
      to: '/payees',
      look: { ...LOOK.store, color: '#0e8f83' },
    },
    {
      id: 'rules',
      label: t('Regras'),
      to: '/rules',
      look: { glyph: 'sliders', color: '#7a6aa8' },
    },
    {
      id: 'tags',
      label: t('Etiquetas'),
      to: '/tags',
      look: { glyph: 'tag', color: '#a8527f' },
    },
    {
      id: 'settings',
      label: t('Configurações'),
      to: '/settings',
      look: { glyph: 'gear', color: '#5c6b82' },
    },
  ];
}

/** Groups of accounts that have an address of their own. */
const ACCOUNT_GROUPS = ['onbudget', 'offbudget', 'closed'];

/**
 * The place a page belongs to, whose colour it takes: `null` is Início, the
 * only one on the bare ground. A card's own page is under Cartões, which the
 * address does not say, so whoever knows the cards tells.
 */
export function placeOfPage(
  pathname: string,
  cardIds: readonly string[] = [],
): PlaceId | null {
  const [, section, id] = pathname.split('/');
  switch (section) {
    case '':
    case undefined:
    case 'home':
      return null;
    case 'accounts':
      if (!id || ACCOUNT_GROUPS.includes(id)) {
        return 'accounts';
      }
      if (id === 'all' || id === 'uncategorized') {
        return 'entries';
      }
      return cardIds.includes(id) ? 'cards' : 'accounts';
    case 'categories':
      return 'spending';
    case 'review':
    case 'transactions':
      return 'entries';
    case 'spending':
    case 'cards':
    case 'subscriptions':
    case 'reports':
      return section;
    default:
      return 'more';
  }
}
