import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { BankSyncPage } from './page-models/bank-sync-page';
import { ConfigurationPage } from './page-models/configuration-page';

test.describe('Mobile Bank Sync', () => {
  let page: Page;
  let bankSyncPage: BankSyncPage;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    await page.setViewportSize({
      width: 350,
      height: 600,
    });
    await page.goto('/');
    await new ConfigurationPage(page).createTestFile();

    bankSyncPage = new BankSyncPage(page);
    await bankSyncPage.goTo();
  });

  test.afterEach(async () => {
    await page?.close();
  });

  test('checks the page visuals', async () => {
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
  });
});
