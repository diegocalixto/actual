import type { Locator, Page } from '@playwright/test';

import type { V2Shell } from './v2-shell';

/** The Contas page, in integer cents. */
export type AccountsBooks = {
  /** What leads the page: the accounts for every day, added up. */
  total: number;
  /** What is kept apart from them, in a list of its own. */
  offBudget: number;
  balances: Record<string, number>;
};

/** One row of the Budget. */
export type CategoryBooks = {
  budgeted: number;
  spent: number;
  available: number;
};

/** The Budget page for the month on screen, in integer cents. */
export type BudgetBooks = {
  toDistribute: number;
  budgeted: number;
  spent: number;
  categories: Record<string, CategoryBooks>;
};

/**
 * A figure the pages print to be read at a glance, without its cents: still in
 * integer cents here, rounded to the unit as the page rounds it.
 */
export type Rounded = number;

/** The Início page: what there is, to the cent, and its buttons, rounded. */
export type HomeBooks = {
  available: number;
  /** On the button Contas; the cards are taken off the figure above it. */
  accounts: Rounded;
  /** On the button Gastos. */
  spent: Rounded;
  /** On the button Relatórios, with its sign. */
  result: Rounded;
};

/** Gastos, for the month that is open. */
export type SpendingBooks = { spent: number };

/** Relatórios, for the month that is open: what was left leads it. */
export type ReportsBooks = {
  net: number;
  income: Rounded;
  expenses: Rounded;
};

/** The words printed beside a figure, which is how a person finds it. */
const LABELS = {
  offBudget: 'Fora do dia a dia',
  accounts: 'Contas',
  spending: 'Gastos',
  reports: 'Relatórios',
  income: 'Entrou',
  expenses: 'Saiu',
  toDistribute: 'A planejar',
  /** What the amount left to plan is called once it is below zero. */
  overbudgeted: 'Planejado a mais',
};

/** "R$ 1.234,56", "−R$ 312.500,00", "R$-60,00", "1,234.56" or "R$ 1.235". */
export function toCents(text: string) {
  if (!/\d/.test(text)) {
    throw new Error(`Not an amount: "${text}"`);
  }
  const isWhole = !/[.,]\d{2}\D*$/.test(text);
  const cents = Number(text.replace(/\D/g, '')) * (isWhole ? 100 : 1);
  // The current screens set a minus sign; the budget and the older screens,
  // a hyphen.
  return /[-−]/.test(text) && cents !== 0 ? -cents : cents;
}

/** Asks for every amount there is, in reading order, instead of a word's. */
const EVERY = '*';

/**
 * The amounts printed beside each of the given words.
 *
 * For every element whose own text is one of the words, the nearest box around
 * it that holds an amount is the one a reader takes them to belong to: a
 * button's name and its figure, a row's name and its columns. The amounts of
 * that box come back in reading order, one list per place the word appears.
 *
 * It runs in the page, so it has to stand alone.
 */
function amountsBeside(root: Element, words: string[]) {
  // With its cents, or with the symbol that says it is money.
  const DIGITS =
    /(?:\d{1,3}(?:[.,]\d{3})*[.,]\d{2}(?!\d)(?!\s?%)(?!\s?pp))|(?:R\$\s?[-−]?\d)/;
  const AMOUNT =
    /[-−+]?\s?(?:R\$)?\s?[-+]?\s?\d{1,3}(?:[.,]\d{3})*[.,]\d{2}|[-−+]?R\$\s?\d{1,3}(?:[.,]\d{3})*/;
  const ALONE = /^[-−+]?(?:R\$)?[-+]?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?$/;

  const ownText = (el: Element) =>
    Array.from(el.childNodes)
      .filter(node => node.nodeType === Node.TEXT_NODE)
      .map(node => (node.textContent ?? '').trim())
      .filter(Boolean)
      .join(' ');
  const isShown = (el: Element) => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0;
  };
  const squashed = (el: Element) => (el.textContent ?? '').replace(/\s/g, '');

  // Every amount on the page, once, with the element that prints all of it:
  // the symbol and the sign are often set in an element of their own.
  const amounts: Array<{ el: Element; text: string }> = [];
  const seen = new Set<Element>();
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('*'))) {
    if (el.tagName === 'STYLE' || el.tagName === 'SCRIPT' || !isShown(el)) {
      continue;
    }
    if (el instanceof HTMLInputElement) {
      if (DIGITS.test(el.value)) amounts.push({ el, text: el.value });
      continue;
    }
    const own = ownText(el);
    if (!DIGITS.test(own)) continue;

    let whole: Element = el;
    while (
      whole.parentElement &&
      root.contains(whole.parentElement) &&
      ALONE.test(squashed(whole.parentElement))
    ) {
      whole = whole.parentElement;
    }
    if (seen.has(whole)) continue;
    seen.add(whole);
    amounts.push({
      el: whole,
      text: ALONE.test(squashed(whole))
        ? squashed(whole)
        : (own.match(AMOUNT)?.[0] ?? own),
    });
  }

  const found: Record<string, string[][]> = {};
  for (const word of words) {
    found[word] = word === '*' ? [amounts.map(({ text }) => text)] : [];
  }
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('*'))) {
    const word = ownText(el);
    if (!(word in found) || !isShown(el)) continue;

    // From the word itself outwards: a phrase holds its own amount.
    for (
      let around: Element | null = el;
      around && root.contains(around);
      around = around.parentElement
    ) {
      const inside = amounts.filter(amount => around.contains(amount.el));
      if (inside.length === 0) continue;
      found[word].push(inside.map(amount => amount.text));
      break;
    }
  }

  return found;
}

/**
 * The money the V2 pages print, as integer cents.
 *
 * One model for both layouts. Each reader takes the page as it is on screen
 * and says nothing of how it got there, so a test can poll it until the page
 * has caught up with what was just entered.
 *
 * A page leads with one figure, under its name and with no words of its own.
 * Every other amount is found by the word printed beside it, never by where it
 * sits in the markup: that is the pairing a person makes, and a figure that
 * moved away from its label would be a defect this model should trip over.
 */
export class V2Books {
  readonly page: Page;
  readonly shell: V2Shell;

  constructor(shell: V2Shell) {
    this.page = shell.page;
    this.shell = shell;
  }

  private async beside(words: string[], root: Locator = this.shell.main) {
    return await root.first().evaluate(amountsBeside, words);
  }

  /** The one amount beside a word, in the first place the word appears. */
  private static single(found: Record<string, string[][]>, word: string) {
    const [first] = found[word] ?? [];
    if (first?.length !== 1) {
      throw new Error(
        `Expected one amount beside "${word}", found ${JSON.stringify(found[word])}.`,
      );
    }
    return toCents(first[0]);
  }

  /** The figure a page is about, and whatever else stands on its colour. */
  private async figuresAtTheTop(
    head: Locator = this.page.getByTestId('place-head'),
  ) {
    const [figures] = (await this.beside([EVERY], head))[EVERY];
    if (figures.length === 0) {
      throw new Error('No figure leads the page yet.');
    }
    return figures.map(toCents);
  }

  /** Contas, with every account of the file listed once. */
  async accounts(names: string[]): Promise<AccountsBooks> {
    const [total] = await this.figuresAtTheTop();
    const listed = await this.shell.main
      .getByRole('button')
      .filter({ hasText: /\d,\d{2}/ })
      .count();
    if (listed !== names.length) {
      throw new Error(`Expected ${names.length} accounts, found ${listed}.`);
    }
    const apart = this.shell.main.getByRole('group', {
      name: LABELS.offBudget,
      exact: true,
    });
    const found = await this.beside(names);

    return {
      total,
      offBudget: V2Books.single(
        await this.beside([LABELS.offBudget], apart),
        LABELS.offBudget,
      ),
      balances: Object.fromEntries(
        names.map(name => [name, V2Books.single(found, name)]),
      ),
    };
  }

  /** The Budget, with the rows of the categories named. */
  async budget(categories: string[]): Promise<BudgetBooks> {
    const plan = this.page.getByTestId('plan-head');
    const [spent, budgeted] = await this.figuresAtTheTop(plan);
    const { toDistribute, overbudgeted } = LABELS;
    const found = await this.beside([toDistribute, overbudgeted], plan);

    return {
      spent,
      budgeted,
      toDistribute: V2Books.single(
        found,
        found[overbudgeted].length > 0 ? overbudgeted : toDistribute,
      ),
      categories: await this.categories(categories),
    };
  }

  /** The rows of the categories named, of whichever month is on screen. */
  async categories(names: string[]): Promise<Record<string, CategoryBooks>> {
    return this.shell.layout === 'desktop'
      ? await this.desktopCategories(names)
      : await this.mobileCategories(names);
  }

  /** A row is its name and three columns: planned, spent, left. */
  private async desktopCategories(categories: string[]) {
    const found = await this.beside(categories);

    return Object.fromEntries(
      categories.map(name => {
        const row = found[name]?.find(amounts => amounts.length === 3);
        if (!row) {
          throw new Error(
            `No row of three amounts for "${name}": ${JSON.stringify(found[name])}.`,
          );
        }
        const [budgeted, spent, available] = row.map(toCents);
        return [name, { budgeted, spent, available }];
      }),
    );
  }

  /**
   * A row says what was spent of what was planned in the name of its plan
   * control, which is what a screen reader's user hears, and prints what is
   * left on its balance control.
   */
  private async mobileCategories(categories: string[]) {
    const rows: Record<string, CategoryBooks> = {};

    for (const name of categories) {
      const plan = await this.page
        .getByRole('button', {
          name: new RegExp(`^Editar o orçamento de ${name}\\.`),
        })
        .getAttribute('aria-label');
      const spoken = plan?.match(/Gasto (.+?) de (.+?) planejado\.$/);
      if (!spoken) {
        throw new Error(`The plan of "${name}" is not spoken: "${plan}".`);
      }
      const balance = await this.page
        .getByRole('button', {
          name: `Abrir menu de saldo de ${name}`,
          exact: true,
        })
        .innerText();

      rows[name] = {
        budgeted: toCents(spoken[2]),
        spent: toCents(spoken[1]),
        available: toCents(balance.split('\n')[0]),
      };
    }

    return rows;
  }

  /** Início: what there is, and what three of its buttons say of it. */
  async home(): Promise<HomeBooks> {
    const [available] = await this.figuresAtTheTop(
      this.shell.main.getByRole('group', {
        name: 'Seu dinheiro, já sem os cartões',
      }),
    );
    const found = await this.beside(
      [LABELS.accounts, LABELS.spending, LABELS.reports],
      this.shell.start.places,
    );

    return {
      available,
      accounts: V2Books.single(found, LABELS.accounts),
      spent: V2Books.single(found, LABELS.spending),
      result: V2Books.single(found, LABELS.reports),
    };
  }

  /** Gastos: the month that is open. */
  async spending(): Promise<SpendingBooks> {
    const [spent] = await this.figuresAtTheTop();
    return { spent };
  }

  /** Assinaturas: what is charged every month, added up. */
  async monthlyCharges(): Promise<number> {
    const [monthly] = await this.figuresAtTheTop();
    return monthly;
  }

  /** Relatórios: what was left of the month that is open, and of what. */
  async reports(): Promise<ReportsBooks> {
    const [net] = await this.figuresAtTheTop();
    const found = await this.beside([LABELS.income, LABELS.expenses]);

    return {
      net,
      income: V2Books.single(found, LABELS.income),
      expenses: V2Books.single(found, LABELS.expenses),
    };
  }
}
