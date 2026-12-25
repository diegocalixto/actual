import type { Locator, Page } from '@playwright/test';

export class SettingsPage {
  readonly page: Page;
  readonly settings: Locator;
  /** The row the export is behind. */
  readonly downloadRow: Locator;
  readonly exportDataButton: Locator;
  readonly switchBudgetTypeButton: Locator;
  readonly advancedRow: Locator;
  readonly experimentalSettingsButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.settings = page.getByTestId('settings');
    this.downloadRow = this.settings.getByRole('button', {
      name: 'Baixar meus dados',
    });
    this.exportDataButton = this.settings.getByRole('button', {
      name: 'Export data',
    });
    this.switchBudgetTypeButton = this.settings.getByRole('button', {
      name: /^Switch to (envelope|tracking) budgeting$/i,
    });
    this.advancedRow = this.settings
      .getByTestId('advanced-settings')
      .getByRole('button');
    this.experimentalSettingsButton = this.settings.getByTestId(
      'experimental-settings',
    );
  }

  async waitFor(...options: Parameters<Locator['waitFor']>) {
    await this.settings.waitFor(...options);
  }

  /** Settings of one kind are behind their row, which opens in place. */
  private async open(row: Locator) {
    await row.waitFor();
    if ((await row.getAttribute('aria-expanded')) !== 'true') {
      await row.click();
    }
  }

  async exportData() {
    await this.open(this.downloadRow);
    await this.exportDataButton.click();
  }

  async showAdvanced() {
    await this.open(this.advancedRow);
  }

  async useBudgetType(budgetType: 'Envelope' | 'Tracking') {
    await this.showAdvanced();
    await this.switchBudgetTypeButton.waitFor();

    const buttonText = await this.switchBudgetTypeButton.textContent();
    if (buttonText?.includes(budgetType.toLowerCase())) {
      await this.switchBudgetTypeButton.click();
    }
  }

  async enableExperimentalFeature(featureName: string) {
    await this.showAdvanced();

    await this.experimentalSettingsButton.waitFor({
      state: 'visible',
      timeout: 2000,
    });
    await this.experimentalSettingsButton.click();

    const featureCheckbox = this.page.getByRole('checkbox', {
      name: featureName,
    });
    await featureCheckbox.waitFor({ state: 'visible' });
    if (!(await featureCheckbox.isChecked())) {
      await featureCheckbox.click();
    }
  }
}
