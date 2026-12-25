import type { Locator, Page } from '@playwright/test';

export class MobileRulesPage {
  readonly page: Page;
  readonly searchBox: Locator;
  readonly addButton: Locator;
  readonly rulesList: Locator;
  readonly emptyMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchBox = page.getByRole('textbox', { name: 'Filter rules…' });
    this.addButton = page.getByRole('button', { name: 'Add new rule' });
    this.rulesList = page.getByRole('main');
    this.emptyMessage = page.getByText('Nenhuma regra');
  }

  async waitFor(options?: {
    state?: 'attached' | 'detached' | 'visible' | 'hidden';
    timeout?: number;
  }) {
    await this.rulesList.waitFor(options);
  }

  /**
   * Search for rules using the search box
   */
  async searchFor(text: string) {
    await this.searchBox.fill(text);
  }

  /**
   * Clear the search box
   */
  async clearSearch() {
    await this.searchBox.fill('');
  }

  /**
   * Get the nth rule item (0-based index)
   */
  getNthRule(index: number) {
    return this.getAllRules().nth(index);
  }

  /**
   * Get all visible rule items
   */
  getAllRules() {
    return this.page.getByRole('grid', { name: 'Rules' }).getByRole('row');
  }

  /**
   * Click on a rule to edit it
   */
  async clickRule(index: number) {
    const rule = this.getNthRule(index);
    await rule.click();
  }

  /**
   * Click the add button to create a new rule
   */
  async clickAddRule() {
    await this.addButton.click();
  }

  /**
   * Get the number of visible rules
   */
  async getRuleCount() {
    const rules = this.getAllRules();
    return await rules.count();
  }
}
