import type { Locator, Page } from '@playwright/test';

import { MorePage } from './more-page';

/** Bancos: one page on both layouts, with a row for each account. */
export class BankSyncPage {
  readonly page: Page;
  readonly accounts: Locator;
  readonly connectButton: Locator;
  /** Where the services are listed; without a server it says it needs one. */
  readonly ways: Locator;

  constructor(page: Page) {
    this.page = page;
    this.accounts = page.getByTestId('bank-sync-account');
    this.connectButton = page.getByRole('button', { name: 'Ligar um banco' });
    this.ways = page.getByText('Connect to an Actual server to set up', {
      exact: false,
    });
  }

  async goTo() {
    await new MorePage(this.page).goTo('Bancos');
    await this.page
      .getByRole('heading', { level: 1, name: 'Bancos' })
      .waitFor();
  }

  async openAccount(name: string) {
    await this.accounts.filter({ hasText: name }).getByRole('button').click();
  }
}
