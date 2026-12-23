import type { Locator, Page } from '@playwright/test';

import { MobileAccountPage } from './mobile-account-page';
import { MobileAccountsPage } from './mobile-accounts-page';
import { MobileBankSyncPage } from './mobile-bank-sync-page';
import { MobileBudgetPage } from './mobile-budget-page';
import { MobilePayeesPage } from './mobile-payees-page';
import { MobileReportsPage } from './mobile-reports-page';
import { MobileRulesPage } from './mobile-rules-page';
import { MobileSchedulesPage } from './mobile-schedules-page';
import { MobileTransactionEntryPage } from './mobile-transaction-entry-page';
import { MorePage } from './more-page';
import type { MoreDestination } from './more-page';
import { SettingsPage } from './settings-page';

/**
 * Where each destination is on the phone: a tab with the bar's own label, or
 * an entry behind "Mais".
 */
const DESTINATIONS = {
  Budget: { route: '/budget', more: 'Orçamento' },
  Accounts: { route: '/accounts', tab: 'Contas' },
  Reports: { route: '/reports', more: 'Relatórios' },
  Schedules: { route: '/schedules', more: 'Agendamentos' },
  Payees: { route: '/payees', more: 'Favorecidos' },
  Rules: { route: '/rules', more: 'Regras' },
  'Bank Sync': { route: '/bank-sync', more: 'Sincronização bancária' },
  Settings: { route: '/settings', more: 'Configurações' },
} satisfies Record<
  string,
  { route: string; tab?: string; more?: MoreDestination }
>;

export class MobileNavigation {
  readonly page: Page;
  readonly heading: Locator;
  readonly navbar: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading');
    this.navbar = page.getByRole('navigation');
  }

  async navigateToPage<T extends { waitFor: Locator['waitFor'] }>(
    pageName: keyof typeof DESTINATIONS,
    pageModelFactory: () => T,
  ): Promise<T> {
    const pageInstance = pageModelFactory();
    const destination: {
      route: string;
      tab?: string;
      more?: MoreDestination;
    } = DESTINATIONS[pageName];

    if (this.page.url().endsWith(destination.route)) {
      // Already on the page.
      return pageInstance;
    }

    await this.navbar.waitFor();

    if (destination.tab) {
      await this.navbar
        .getByRole('link', { name: destination.tab, exact: true })
        .click();
    } else if (destination.more) {
      await new MorePage(this.page).goTo(destination.more);
    }

    await pageInstance.waitFor();

    return pageInstance;
  }

  async goToBudgetPage() {
    return await this.navigateToPage(
      'Budget',
      () => new MobileBudgetPage(this.page),
    );
  }

  async goToAccountsPage() {
    return await this.navigateToPage(
      'Accounts',
      () => new MobileAccountsPage(this.page),
    );
  }

  async goToUncategorizedPage() {
    // The budget is where what has no category stands in the way: its banner
    // is named "Categorizar transações sem categoria".
    await this.goToBudgetPage();
    await this.page.getByRole('button', { name: /^Categoriz/ }).click();

    return new MobileAccountPage(this.page);
  }

  /** By hand is the exception, so the form is one step away: in Contas. */
  async goToTransactionEntryPage() {
    await this.goToAccountsPage();
    await this.page.getByRole('button', { name: 'Lançar à mão' }).click();

    const entryPage = new MobileTransactionEntryPage(this.page);
    await entryPage.waitFor();
    return entryPage;
  }

  async goToReportsPage() {
    return await this.navigateToPage(
      'Reports',
      () => new MobileReportsPage(this.page),
    );
  }

  async goToPayeesPage() {
    return await this.navigateToPage(
      'Payees',
      () => new MobilePayeesPage(this.page),
    );
  }

  async goToSchedulesPage() {
    return this.navigateToPage(
      'Schedules',
      () => new MobileSchedulesPage(this.page),
    );
  }

  async goToRulesPage() {
    return await this.navigateToPage(
      'Rules',
      () => new MobileRulesPage(this.page),
    );
  }

  async goToBankSyncPage() {
    return await this.navigateToPage(
      'Bank Sync',
      () => new MobileBankSyncPage(this.page),
    );
  }

  async goToSettingsPage() {
    return await this.navigateToPage(
      'Settings',
      () => new SettingsPage(this.page),
    );
  }
}
