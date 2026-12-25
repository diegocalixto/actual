import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/** The six buttons of Início, by the word printed on each. */
export type Place =
  | 'Gastos'
  | 'Cartões'
  | 'Contas'
  | 'Assinaturas'
  | 'Extrato'
  | 'Relatórios';

/** More steps than any screen is away from Início. */
const DEEPEST = 6;

/**
 * Getting about. The desktop has a rail that is always there; the phone has no
 * bar at all: every screen leads back to Início, and its buttons lead to the
 * rest. A test says where it wants to be, and this knows how one gets there.
 */
export class StartPage {
  readonly page: Page;
  /** The desktop's rail; a phone has none. */
  readonly rail: Locator;
  /** The buttons of Início. */
  readonly places: Locator;
  readonly title: Locator;

  constructor(page: Page) {
    this.page = page;
    this.rail = page.getByRole('navigation', { name: /^(Main|Principal)$/ });
    this.places = page.getByRole('navigation', { name: 'O que você quer ver' });
    this.title = page.getByRole('heading', { level: 1 }).first();
  }

  /** Back to Início, one screen at a time where there is no rail. */
  async open() {
    if (await this.rail.isVisible()) {
      await this.rail
        .getByRole('link', { name: 'Início', exact: true })
        .click();
      await expect(this.title).toHaveText('Início');
      return;
    }

    const back = this.page.getByRole('button', { name: /^(Back|Voltar)$/ });
    for (let steps = 0; steps < DEEPEST; steps++) {
      const here = (await this.title.textContent()) ?? '';
      if (here === 'Início') {
        return;
      }
      await back.click();
      // One press for each screen: a second one would leave the next too.
      await expect(this.title).not.toHaveText(here, { timeout: 20_000 });
    }
    await expect(this.title).toHaveText('Início');
  }

  async goTo(place: Place) {
    if (await this.rail.isVisible()) {
      await this.rail.getByRole('link', { name: place, exact: true }).click();
      return;
    }
    await this.open();
    // A button says its name and then how that side of the money is going.
    await this.places
      .getByRole('link', { name: new RegExp(`^${place}\\b`) })
      .click();
    // The way back is told by the title: not before it is the new page's.
    await expect(this.title).not.toHaveText('Início');
  }
}
