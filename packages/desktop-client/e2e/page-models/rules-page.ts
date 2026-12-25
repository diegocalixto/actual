import type { Locator, Page } from '@playwright/test';

import { EditRuleModal } from './edit-rule-modal';

export class RulesPage {
  readonly page: Page;
  readonly searchBox: Locator;
  readonly createNewRuleButton: Locator;
  readonly rules: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchBox = page.getByRole('textbox', { name: 'Filter rules…' });
    this.createNewRuleButton = page.getByRole('button', {
      name: 'Create new rule',
    });
    this.rules = page.getByTestId('table').getByTestId('row');
  }

  /**
   * Open the edit rule modal to create a new rule.
   */
  async createNewRule() {
    await this.createNewRuleButton.click();
    return new EditRuleModal(this.page.getByTestId('edit-rule-modal'));
  }

  /**
   * The nth-rule, which reads as one line: what it looks for, and what
   * becomes of what it finds.
   * 0-based index
   */
  getNthRule(index: number) {
    return this.rules.nth(index).getByRole('button');
  }

  async searchFor(text: string) {
    await this.searchBox.fill(text);
  }

  async rightClickNthRule(index: number) {
    await this.rules.nth(index).click({ button: 'right' });
  }
}
