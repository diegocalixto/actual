import type { ComponentType, SVGProps } from 'react';
import { useTranslation } from 'react-i18next';

import {
  SvgChartPie,
  SvgCheckmark,
  SvgCog,
  SvgCreditCard,
  SvgDotsHorizontalTriple,
  SvgHome,
  SvgPiggyBank,
  SvgRefresh,
  SvgReports,
  SvgStoreFront,
  SvgTag,
  SvgTuning,
  SvgWallet,
} from '@actual-app/components/icons/v1';
import { SvgCalendar3 } from '@actual-app/components/icons/v2';

import { useIsTestEnv } from '#hooks/useIsTestEnv';
import { useSyncServerStatus } from '#hooks/useSyncServerStatus';

export type NavIcon = ComponentType<SVGProps<SVGSVGElement>>;

export type NavItem = {
  /** Stable key, also used as the React key. */
  id: string;
  label: string;
  /** An existing route. Nothing here is a placeholder. */
  to: string;
  Icon: NavIcon;
  /** What it is for, in a few words. */
  description?: string;
  /** Other addresses this entry stands for. */
  holds?: readonly string[];
};

export type NavGroup = {
  id: string;
  label: string;
  /** A hue token of the screens' own scope. */
  hue: string;
  items: NavItem[];
};

/** Everything reached through "Mais". */
const BEHIND_MORE = [
  '/review',
  '/reports',
  '/budget',
  '/categories',
  '/schedules',
  '/bank-sync',
  '/settings',
  '/rules',
  '/payees',
  '/tags',
] as const;

/**
 * The product's navigation model, the same on the phone and on the desktop.
 *
 * Four questions a person opens the app with — how am I doing, where did it
 * go, what is where, what repeats — and one entry for everything else. A
 * budget, a rule or a payee is not on that list any more: the app files and
 * reconciles by itself, so those are tools for someone who goes looking.
 */
export function usePrimaryNav(): NavItem[] {
  const { t } = useTranslation();

  return [
    { id: 'overview', label: t('Início'), to: '/home', Icon: SvgHome },
    { id: 'spending', label: t('Gastos'), to: '/spending', Icon: SvgChartPie },
    { id: 'accounts', label: t('Contas'), to: '/accounts', Icon: SvgWallet },
    {
      id: 'subscriptions',
      label: t('Assinaturas'),
      to: '/subscriptions',
      Icon: SvgRefresh,
    },
    {
      id: 'more',
      label: t('Mais'),
      to: '/more',
      Icon: SvgDotsHorizontalTriple,
      holds: BEHIND_MORE,
    },
  ];
}

/** What "Mais" opens, grouped by what it is for. */
export function useMoreGroups(): NavGroup[] {
  const { t } = useTranslation();
  const syncServerStatus = useSyncServerStatus();
  const isTestEnv = useIsTestEnv();
  const isUsingServer = syncServerStatus !== 'no-server' || isTestEnv;

  return [
    {
      id: 'follow',
      label: t('Acompanhar'),
      hue: 'var(--dfl-hue-violet)',
      items: [
        {
          id: 'review',
          label: t('Revisar'),
          description: t('O que foi feito sozinho e o que falta confirmar'),
          to: '/review',
          Icon: SvgCheckmark,
        },
        {
          id: 'reports',
          label: t('Relatórios'),
          description: t('Gráficos de meses, patrimônio e categorias'),
          to: '/reports',
          Icon: SvgReports,
        },
      ],
    },
    {
      id: 'plan',
      label: t('Planejar'),
      hue: 'var(--dfl-hue-blue)',
      items: [
        {
          id: 'budget',
          label: t('Orçamento'),
          description: t('Separar um valor para cada categoria'),
          to: '/budget',
          Icon: SvgPiggyBank,
        },
        {
          id: 'schedules',
          label: t('Agendamentos'),
          description: t('Contas que você quer anotar antes da hora'),
          to: '/schedules',
          Icon: SvgCalendar3,
        },
      ],
    },
    {
      id: 'app',
      label: t('Aplicativo'),
      hue: 'var(--dfl-hue-cyan)',
      items: [
        ...(isUsingServer
          ? [
              {
                id: 'bank-sync',
                label: t('Sincronização bancária'),
                description: t('De quais bancos os lançamentos vêm'),
                to: '/bank-sync',
                Icon: SvgCreditCard,
              },
            ]
          : []),
        {
          id: 'settings',
          label: t('Configurações'),
          description: t('Aparência, formatos e cópia dos dados'),
          to: '/settings',
          Icon: SvgCog,
        },
      ],
    },
    {
      id: 'advanced',
      label: t('Avançado'),
      hue: 'var(--dfl-hue-neutral)',
      items: [
        {
          id: 'payees',
          label: t('Favorecidos'),
          description: t('Os nomes de quem você paga ou de quem te paga'),
          to: '/payees',
          Icon: SvgStoreFront,
        },
        {
          id: 'rules',
          label: t('Regras'),
          description: t('Exceções suas à classificação automática'),
          to: '/rules',
          Icon: SvgTuning,
        },
        {
          id: 'tags',
          label: t('Etiquetas'),
          description: t('Marcas nas anotações, como #viagem'),
          to: '/tags',
          Icon: SvgTag,
        },
      ],
    },
  ];
}

const isUnder = (path: string, pathname: string) =>
  pathname === path || pathname.startsWith(`${path}/`);

/** Whether a page is one of those "Mais" leads to. */
export function isBehindMore(pathname: string): boolean {
  return BEHIND_MORE.some(path => isUnder(path, pathname));
}

/**
 * Whether a nav entry owns the current location. Prefix matching so that
 * `/accounts/:id` keeps Contas lit, and "Mais" stays lit on every page it
 * holds, which is what an indicator is for.
 */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return [item.to, ...(item.holds ?? [])].some(path => isUnder(path, pathname));
}
