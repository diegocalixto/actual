import type { Locator, Page } from '@playwright/test';

import { MobileAccountPage } from './mobile-account-page';

export class MobileAccountsPage {
  readonly page: Page;
  readonly accountList: Locator;
  readonly accountListItems: Locator;

  constructor(page: Page) {
    this.page = page;

    this.accountList = this.page
      .getByRole('main')
      .getByRole('group', { name: 'Contas', exact: true });
    this.accountListItems = this.accountList.getByRole('button');
  }

  async waitFor(...options: Parameters<Locator['waitFor']>) {
    await this.accountList.waitFor(...options);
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
