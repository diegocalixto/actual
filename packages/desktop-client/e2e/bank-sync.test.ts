import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { BankSyncPage } from './page-models/bank-sync-page';
import { ConfigurationPage } from './page-models/configuration-page';

test.describe('Bank Sync', () => {
  let page: Page;
  let bankSyncPage: BankSyncPage;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    await page.goto('/');
    await new ConfigurationPage(page).createTestFile();

    bankSyncPage = new BankSyncPage(page);
    await bankSyncPage.goTo();
  });

  test.afterEach(async () => {
    await page?.close();
  });

  test('checks the page visuals', async () => {
    // Every account of the file, and which of them no bank fills in.
    await expect(bankSyncPage.accounts).toHaveCount(8);
    await expect(
      bankSyncPage.accounts.filter({ hasText: 'HSBC' }),
    ).toContainText('Não ligada a um banco');
    await expect(page).toMatchThemeScreenshots();
  });

  test('the ways to connect a bank open when they are asked for', async () => {
    await expect(bankSyncPage.ways).toHaveCount(0);
    await bankSyncPage.connectButton.click();
    await expect(bankSyncPage.ways).toBeVisible();
    await bankSyncPage.connectButton.click();
    await expect(bankSyncPage.ways).toHaveCount(0);
  });

  test('an account no bank fills in can be connected to one', async () => {
    await bankSyncPage.openAccount('HSBC');
    await expect(page.getByRole('dialog')).toBeVisible();
  });
});
