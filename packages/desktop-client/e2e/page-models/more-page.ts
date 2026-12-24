import type { Page } from '@playwright/test';

import { StartPage } from './start-page';

/** What "Mais" leads to, by the words under its drawings. */
export type MoreDestination =
  | 'Revisar'
  | 'Orçamento'
  | 'Agendamentos'
  | 'Bancos'
  | 'Favorecidos'
  | 'Regras'
  | 'Etiquetas'
  | 'Configurações';

/**
 * "Mais": the way to everything that is not for every day. The desktop's rail
 * ends on it; on the phone it is the mark in the corner of Início.
 */
export class MorePage {
  readonly page: Page;
  private readonly start: StartPage;

  constructor(page: Page) {
    this.page = page;
    this.start = new StartPage(page);
  }

  async open() {
    if (await this.start.rail.isVisible()) {
      await this.start.rail
        .getByRole('link', { name: 'Mais', exact: true })
        .click();
    } else {
      await this.start.open();
      await this.page
        .getByRole('button', { name: 'Mais', exact: true })
        .click();
    }
    await this.page
      .getByRole('heading', { level: 1, name: 'Mais', exact: true })
      .waitFor();
  }

  async goTo(destination: MoreDestination) {
    await this.open();
    // Revisar says its name and then how many answers it waits for.
    await this.page
      .getByRole('main')
      .getByRole('link', { name: new RegExp(`(^|\\s)${destination}$`) })
      .click();
  }
}
