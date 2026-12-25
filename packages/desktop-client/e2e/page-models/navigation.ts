import type { Locator, Page } from '@playwright/test';

import { AccountPage } from './account-page';
import { BudgetPage } from './budget-page';
import { MorePage } from './more-page';
import { PayeesPage } from './payees-page';
import { ReportsPage } from './reports-page';
import { RulesPage } from './rules-page';
import { SchedulesPage } from './schedules-page';
import { SettingsPage } from './settings-page';
import { StartPage } from './start-page';

type AccountEntry = {
  name: string;
  balance: number;
  offBudget: boolean;
};

/**
 * Click a React Aria <Button> via a programmatic browser-side click.
 *
 * React Aria components re-render on focus state changes (`data-focused`,
 * `data-focus-visible`). Under parallel CI load, Playwright's `.click()`
 * stability check often sees the DOM node get detached and re-mounted
 * mid-action, leading to "element was detached from the DOM, retrying"
 * loops that exhaust the test timeout.
 *
 * `dispatchEvent('click')` is documented to skip stability checks but
 * dispatches a generic `Event` that React Aria's pointer-based onPress
 * does not respond to, so it doesn't actually activate the button.
 *
 * Calling `.click()` inside `page.evaluate` runs synchronously in the
 * browser: querySelector + click happen in one JS task with no CDP
 * roundtrip in between, so React has no chance to re-render between
 * resolution and click. HTMLElement.click() dispatches a real MouseEvent
 * that React Aria handles correctly.
 */
async function clickReactAriaButton(locator: Locator): Promise<void> {
  await locator.evaluate((el: HTMLElement) => el.click());
}

/**
 * Fill a React-controlled input via the native value setter + input event.
 *
 * React's controlled inputs respond to `input` events to update state.
 * Playwright's `.fill()` clears + types, dispatching multiple events that
 * each cause React Aria's input wrappers to re-render. Under load this
 * loops indefinitely as `.fill()`'s editability check keeps seeing
 * detached nodes.
 *
 * The native value setter pattern (https://stackoverflow.com/q/23892547)
 * sets the value once and dispatches a single input event. React
 * processes one state update and one re-render, then the input is stable.
 */
async function fillReactInput(locator: Locator, value: string): Promise<void> {
  await locator.evaluate((el, val) => {
    const input = el as HTMLInputElement;
    // oxlint-disable-next-line typescript/unbound-method -- documented React-controlled-input pattern
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )?.set;
    setter?.call(input, val);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class Navigation {
  readonly page: Page;
  private readonly start: StartPage;
  private readonly more: MorePage;

  constructor(page: Page) {
    this.page = page;
    this.start = new StartPage(page);
    this.more = new MorePage(page);
  }

  /**
   * Accounts are not links in a sidebar: each one is a card of the page
   * Contas, and that card is what opens its register. The combined register,
   * the sidebar's "All accounts", is a place of its own: Extrato.
   */
  async goToAccountPage(accountName: string) {
    if (accountName === 'All accounts') {
      await this.start.goTo('Extrato');
    } else {
      await this.start.goTo('Contas');
      await this.page
        .getByRole('main')
        .getByRole('button', {
          // A card says its name and then its balance.
          name: new RegExp(`^${escapeRegExp(accountName)} [−\\dR]`),
        })
        .click();
    }

    // One register gives way to another on the same screen, and forgets what
    // was searched in it as it does: wait for the one that was asked for.
    const accountPage = new AccountPage(this.page);
    await accountPage.accountName
      .filter({
        hasText: accountName === 'All accounts' ? 'Extrato' : accountName,
      })
      .waitFor();
    await accountPage.waitFor();
    return accountPage;
  }

  /** The dashboard of widgets, which the page Relatórios leads to. */
  async goToReportsPage() {
    await this.start.goTo('Relatórios');
    await this.page
      .getByRole('main')
      .getByRole('link', { name: 'Painel', exact: true })
      .click();

    return new ReportsPage(this.page);
  }

  async goToBudgetPage() {
    await this.more.goTo('Orçamento');

    const budgetPage = new BudgetPage(this.page);
    await budgetPage.waitFor({ state: 'visible' });
    return budgetPage;
  }

  async goToSchedulesPage() {
    await this.more.goTo('Agendamentos');

    return new SchedulesPage(this.page);
  }

  async goToRulesPage() {
    await this.more.goTo('Regras');

    return new RulesPage(this.page);
  }

  async goToPayeesPage() {
    await this.more.goTo('Favorecidos');

    return new PayeesPage(this.page);
  }

  async goToSettingsPage() {
    await this.more.goTo('Configurações');

    return new SettingsPage(this.page);
  }

  async createAccount(data: AccountEntry) {
    // "Adicionar conta" lives on the page Contas, not in a sidebar that is
    // always on screen.
    await this.start.goTo('Contas');
    await this.page
      .getByRole('main')
      .getByRole('button', { name: 'Adicionar conta', exact: true })
      .click();

    // Wait for the form heading to confirm it is fully mounted before
    // touching any fields.
    await this.page
      .getByRole('heading', { name: 'Add account' })
      .waitFor({ state: 'visible' });

    await fillReactInput(this.page.getByLabel('Name'), data.name);
    await fillReactInput(this.page.getByLabel('Balance'), String(data.balance));

    if (data.offBudget) {
      await this.page.getByLabel('Off budget').click();
    }

    await clickReactAriaButton(
      this.page.getByRole('button', { name: 'Create', exact: true }),
    );

    const accountPage = new AccountPage(this.page);
    await accountPage.waitFor();
    if (data.balance !== 0) {
      await accountPage.transactionTableRow.first().waitFor();
    }
    return accountPage;
  }

  async clickOnNoServer() {
    await this.page.getByRole('button', { name: 'No server' }).click();
  }
}
