import type { Page } from '@playwright/test';

/** What "Mais" leads to, by the words printed on its rows. */
export type MoreDestination =
  | 'Revisar'
  | 'Relatórios'
  | 'Orçamento'
  | 'Agendamentos'
  | 'Sincronização bancária'
  | 'Configurações'
  | 'Favorecidos'
  | 'Regras'
  | 'Etiquetas';

/**
 * "Mais": the last entry of the navigation, on the rail and on the phone's
 * bar alike, and the way to everything that is not for every day.
 */
export class MorePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async open() {
    await this.page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Mais', exact: true })
      .click();
    await this.page
      .getByRole('heading', { level: 1, name: 'Mais', exact: true })
      .waitFor();
  }

  async goTo(destination: MoreDestination) {
    await this.open();
    // A row says its name and then what it is for.
    await this.page
      .getByRole('main')
      .getByRole('button', { name: new RegExp(`^${destination} `) })
      .click();
  }
}
