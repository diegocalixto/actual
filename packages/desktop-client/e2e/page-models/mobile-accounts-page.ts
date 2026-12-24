import type { Locator, Page } from '@playwright/test';

import { MobileAccountPage } from './mobile-account-page';

export class MobileAccountsPage {
  readonly page: Page;
  /** The accounts for every day, and under them those kept apart. */
  readonly accountListItems: Locator;

  constructor(page: Page) {
    this.page = page;

    // An account is the only thing on the page that is pressed and has cents.
    this.accountListItems = this.page
      .getByRole('main')
      .getByRole('button')
      .filter({ hasText: /\d,\d{2}/ });
  }

  async waitFor(...options: Parameters<Locator['waitFor']>) {
    await this.accountListItems.first().waitFor(...options);
  }

  /** The row of an account: its name, then its balance. */
  getAccount(name: string) {
    return this.accountListItems.filter({ hasText: name });
  }

  async openAccount(name: string) {
    await this.getAccount(name).click();

    return new MobileAccountPage(this.page);
  }
}
