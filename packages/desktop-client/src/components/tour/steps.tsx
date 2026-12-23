import { Trans } from 'react-i18next';
import type { Step } from 'react-joyride';

import type { TourId } from './TourProvider';

/** An entry of the rail, by where it leads: always on screen, on any page. */
const railEntry = (path: string) => `[role="navigation"] a[href$="${path}"]`;

/** What each entry of the rail answers. The app asks for nothing else. */
const appTour: Step[] = [
  {
    id: 'welcome',
    target: 'body',
    placement: 'center',
    title: <Trans>Conheça o app em um minuto</Trans>,
    content: (
      <Trans>
        Os lançamentos chegam dos bancos todo dia e são classificados e
        conferidos sozinhos. Este passeio mostra onde está cada resposta.
      </Trans>
    ),
  },
  {
    id: 'today',
    target: railEntry('/home'),
    placement: 'right',
    title: <Trans>Início</Trans>,
    content: (
      <Trans>
        Quanto você tem, já sem os cartões, como vai o mês e o que ainda vem até
        o salário. Se algo precisar de você, o aviso aparece aqui.
      </Trans>
    ),
  },
  {
    id: 'spending',
    target: railEntry('/spending'),
    placement: 'right',
    title: <Trans>Gastos</Trans>,
    content: (
      <Trans>
        Para onde foi o dinheiro de cada mês, comparado com o seu normal. Uma
        categoria abre os lugares, e um lugar abre as compras.
      </Trans>
    ),
  },
  {
    id: 'accounts',
    target: railEntry('/accounts'),
    placement: 'right',
    title: <Trans>Contas</Trans>,
    content: (
      <Trans>
        O saldo de cada conta e a fatura de cada cartão, conferidos com o que o
        banco informa.
      </Trans>
    ),
  },
  {
    id: 'subscriptions',
    target: railEntry('/subscriptions'),
    placement: 'right',
    title: <Trans>Assinaturas</Trans>,
    content: (
      <Trans>
        O que é cobrado todo mês, achado nos próprios lançamentos: o que subiu
        de preço, o que é cobrado em dobro e o que parou de vir.
      </Trans>
    ),
  },
  {
    id: 'more',
    target: railEntry('/more'),
    placement: 'right-end',
    title: <Trans>Mais</Trans>,
    content: (
      <Trans>
        Em Revisar está tudo o que foi feito sozinho, e dá para desfazer. O
        resto são ferramentas para quando você quiser: relatórios, orçamento,
        regras e configurações.
      </Trans>
    ),
  },
  {
    id: 'help-menu',
    target: '[data-testid="help-menu-button"]',
    placement: 'bottom-end',
    title: <Trans>Getting Help</Trans>,
    content: <Trans>Este passeio fica guardado aqui, no menu de ajuda.</Trans>,
  },
];

const tours: Record<TourId, Step[]> = { 'app-tour': appTour };

export function getTourSteps(tourId: TourId): Step[] {
  return tours[tourId];
}
