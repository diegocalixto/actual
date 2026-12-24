/**
 * The smoke suite of the V2 pages — Início and the places behind its buttons,
 * the Budget behind "Mais" — shared by the desktop and the phone layout:
 *
 *   yarn workspace @actual-app/web run playwright test v2-pages --browser=chromium
 *
 * `v2-pages.test.ts` runs it at 1440×900 and `v2-pages.mobile.test.ts` at
 * 428×926 with touch. It asserts what a person relies on rather than how a
 * page is built: that every page can be reached, that the accounts and the
 * categories of the test file are on it, that the balances add up, that
 * privacy mode leaves no amount readable, that a control is large enough for
 * the finger it is meant for, and that an amount is printed whole however long
 * it is.
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { ConfigurationPage } from './page-models/configuration-page';
import { MorePage } from './page-models/more-page';
import type { Place } from './page-models/start-page';
import { toCents, V2Books } from './page-models/v2-books';
import { V2Budget } from './page-models/v2-budget';
import {
  V2_NARROWER as NARROWER,
  V2_PAGES,
  V2Shell,
  V2_VIEWPORTS as VIEWPORTS,
} from './page-models/v2-shell';
import type { V2Layout, V2PageName } from './page-models/v2-shell';

/** The accounts of the test file, as Contas lists them: the biggest first. */
const ON_BUDGET = [
  'HSBC',
  'Ally Savings',
  'Capital One Checking',
  'Bank of America',
];
/** Those kept outside the budget, which have a list of their own. */
const OFF_BUDGET = ['Vanguard 401k', 'Mortgage', 'House Asset', 'Roth IRA'];

/** The expense categories of the test file. */
const EXPENSE_CATEGORIES = [
  'Food',
  'Restaurants',
  'Entertainment',
  'Clothing',
  'General',
  'Gift',
  'Medical',
  'Savings',
  'Cell',
  'Internet',
  'Mortgage',
  'Water',
  'Power',
];

/** The six buttons of Início, in the order they are read. */
const PLACES: Array<{ name: Place; route: string }> = [
  { name: 'Gastos', route: '/spending' },
  { name: 'Cartões', route: '/cards' },
  { name: 'Contas', route: '/accounts' },
  { name: 'Assinaturas', route: '/subscriptions' },
  { name: 'Extrato', route: '/accounts/all' },
  { name: 'Relatórios', route: '/reports' },
];

/** The smallest side iOS asks of something a finger has to hit. */
const TOUCH_TARGET = 44;

/**
 * The V2 pages, on one layout.
 *
 * Read-only by design: every test looks, navigates or flips a display
 * preference, so the whole group shares one page and one test file instead of
 * building a file per test. A failure stops the group, and a retry builds a
 * fresh file. The one test that writes — it plans a category in the millions
 * to see the amount printed whole — is the last, so nothing reads the file
 * after it.
 */
export function describeV2Pages(layout: V2Layout) {
  test.describe(`V2 pages (${layout})`, () => {
    // Some of the tests visit every page, and more than once.
    test.describe.configure({ mode: 'serial', timeout: 120_000 });

    let page: Page;
    let shell: V2Shell;
    let books: V2Books;

    test.beforeAll(async ({ browser }, testInfo) => {
      // Building the test file is most of the group's cost.
      testInfo.setTimeout(120_000);

      page = await browser.newPage(VIEWPORTS[layout]);
      await page.goto('/');
      await new ConfigurationPage(page).createTestFile();
      shell = new V2Shell(page, layout);
      books = new V2Books(shell);
    });

    test.afterEach(async () => {
      // Whatever a test did with privacy mode, the next one starts with it off.
      await shell.setPrivacy(false);
    });

    test.afterAll(async () => {
      await page?.close();
    });

    const heading = (name: string) =>
      shell.main.getByRole('heading', { level: 2, name, exact: true });

    /** A month of the row of bars, by its name: the bars are the control. */
    const bar = (month: string) =>
      shell.main.getByRole('button', { name: new RegExp(`^${month}`) });

    test('every page is reached, and says where one is', async () => {
      for (const name of V2_PAGES) {
        await shell.goTo(name);

        await expect(page).toHaveURL(new RegExp(`${shell.routeOf(name)}(/|$)`));
        await expect(shell.title).toHaveText(shell.titleOf(name));
        if (layout === 'desktop') {
          // What "Mais" leads to keeps it lit: one is still inside it.
          await expect(shell.currentDestination).toHaveText(
            shell.labelOf(name),
          );
        }
      }
    });

    test('Início is one figure and six buttons, and each opens its page', async () => {
      // The figure Contas leads with is the one Início has to repeat.
      await shell.goTo('accounts');
      await shell.settledFigures();
      const { total } = await books.accounts([...ON_BUDGET, ...OFF_BUDGET]);

      await shell.goTo('home');
      await expect(async () => {
        expect((await books.home()).available).toBe(total);
      }).toPass();

      const buttons = shell.start.places.getByRole('link');
      await expect(buttons).toHaveCount(PLACES.length);
      const words = await buttons.allInnerTexts();
      expect(words.map(text => text.split('\n')[0])).toEqual(
        PLACES.map(({ name }) => name),
      );
      // With nothing to ask, no button is lit with a question.
      await expect(shell.main.getByLabel(/^\d+ sem categoria$/)).toHaveCount(0);

      for (const { name, route } of PLACES) {
        await shell.goTo('home');
        await buttons.filter({ hasText: new RegExp(`^${name}`) }).click();
        await expect(page).toHaveURL(new RegExp(`${route}$`));
        await expect(shell.title.first()).not.toHaveText('Início');
      }
    });

    if (layout === 'desktop') {
      test('Início has room for the month and what comes next', async () => {
        await shell.goTo('home');

        await expect(heading('Janeiro')).toBeVisible();
        await expect(heading('A seguir')).toBeVisible();
        // A category of the month opens where its money is listed.
        await shell.main.getByRole('button', { name: /Clothing$/ }).click();
        await shell.waitForPage('spending');
        await expect(
          shell.main.getByRole('button', { name: /Clothing$/ }),
        ).toHaveAttribute('aria-pressed', 'true');
      });
    }

    test('Gastos opens a category, and goes to another month', async () => {
      await shell.goTo('spending');

      const category = (name: string) =>
        shell.main.getByRole('button', { name: new RegExp(` ${name}$`) });
      // The shop the category's one purchase was made at, listed under it.
      const shop = shell.main.getByRole('button', { name: /^Online store/ });
      await shell.settledFigures();
      const january = await books.spending();
      await category('Food').click();
      if (layout === 'desktop') {
        await expect(category('Food')).toHaveAttribute('aria-pressed', 'true');
        await expect(heading('Food')).toBeVisible();
        await expect(shop).toBeVisible();
        await category('Food').click();
        await expect(heading('Food')).toHaveCount(0);
      } else {
        // On the phone the category is a page of its own, one step in.
        await expect(shell.title).toHaveText('Food');
        await expect(shop).toBeVisible();
        await shell.settledFigures();
        const { spent } = await books.spending();
        expect(spent).toBeLessThan(january.spent);
        await page.getByRole('button', { name: 'Back' }).click();
        await shell.waitForPage('spending');
      }

      // The bars are the way back in time; the month is in the address.
      await expect(bar('janeiro')).toHaveAttribute('aria-pressed', 'true');
      await bar('dezembro').click();
      await expect(page).toHaveURL(/month=2016-12/);
      await expect(bar('dezembro')).toHaveAttribute('aria-pressed', 'true');
      await expect(async () => {
        const december = await books.spending();
        expect(december.spent).toBeGreaterThan(january.spent);
      }).toPass();
    });

    test('Assinaturas adds up what it lists', async () => {
      await shell.goTo('subscriptions');

      // What stopped is listed apart, under a title of its own.
      const all = shell.main.getByRole('button').getByText(/^[\d.]+,\d{2}$/);
      const stopped = shell.main
        .getByRole('group', { name: 'Pararam' })
        .getByRole('button')
        .getByText(/^[\d.]+,\d{2}$/);
      await expect(all.first()).toBeVisible();
      const sumOf = (amounts: string[]) =>
        amounts.reduce((sum, amount) => sum + toCents(amount), 0);
      expect(await books.monthlyCharges()).toBe(
        sumOf(await all.allInnerTexts()) - sumOf(await stopped.allInnerTexts()),
      );
    });

    test('Budget lists the categories of the month and steps between months', async () => {
      await shell.goTo('budget');

      const categories = shell.main.getByTestId('category-name');
      await expect(categories.first()).toBeVisible();
      const names = await categories.allInnerTexts();
      expect(names).toEqual(expect.arrayContaining(EXPENSE_CATEGORIES));

      if (layout === 'desktop') {
        // One editable plan per expense category, each named for its own.
        await expect(shell.main.getByRole('textbox')).toHaveCount(
          EXPENSE_CATEGORIES.length,
        );
        for (const category of EXPENSE_CATEGORIES) {
          await expect(
            shell.main.getByRole('textbox', {
              name: `Planejado para ${category}`,
              exact: true,
            }),
          ).toHaveCount(1);
          // And one set of actions, which says whose it is.
          await expect(
            shell.main.getByRole('button', {
              name: `Ações da categoria ${category}`,
              exact: true,
            }),
          ).toHaveCount(1);
        }
      } else {
        await expect(shell.main.getByTestId('category-group-name')).toHaveText([
          'Usual Expenses',
          'Bills',
          'Income',
        ]);
      }
      await expect
        .poll(async () => (await shell.figures()).readable.length)
        .toBeGreaterThan(EXPENSE_CATEGORIES.length);

      // Stepping back a month and forward again: the month named on the page
      // changes and comes back. Looking at another month writes nothing.
      const { month } = new V2Budget(shell);
      const current = await month.innerText();

      await page.getByRole('button', { name: 'Mês anterior' }).click();
      await expect(month).not.toHaveText(current);
      await expect(categories.first()).toBeVisible();

      await page.getByRole('button', { name: 'Próximo mês' }).click();
      await expect(month).toHaveText(current);
    });

    test('Contas lists every account once, and each list adds up', async () => {
      await shell.goTo('accounts');
      await shell.settledFigures();

      // Every account of the file, no other, and in two lists: what is there
      // for every day, and what is kept apart from it.
      const { total, offBudget, balances } = await books.accounts([
        ...ON_BUDGET,
        ...OFF_BUDGET,
      ]);
      const sumOf = (names: string[]) =>
        names.reduce((sum, name) => sum + balances[name], 0);
      // Only the money for every day leads the page.
      expect(total).toBe(sumOf(ON_BUDGET));
      expect(total).not.toBe(0);
      expect(offBudget).toBe(sumOf(OFF_BUDGET));

      // Below zero, the minus leads, and is a minus and no hyphen.
      await expect(
        shell.main.getByRole('button', { name: /^Mortgage/ }),
      ).toContainText(/−312\.500,00/);
    });

    test('Cartões says how a card gets there', async () => {
      await shell.goTo('cards');

      // Nobody has one in the test file: nothing is owed, and it says why.
      await expect(
        shell.main.getByText('Um cartão ligado ao banco aparece aqui', {
          exact: false,
        }),
      ).toBeVisible();
      expect((await shell.settledFigures()).readable).toEqual(['0,00']);
    });

    test('Relatórios shows what was left, day by day', async () => {
      await shell.goTo('reports');

      // Two facts beside the figure, and the same two names on the chart.
      for (const word of ['Entrou', 'Saiu']) {
        await expect(
          shell.main.getByText(new RegExp(`^${word} R\\$ `)),
        ).toBeVisible();
        await expect(shell.main.getByText(word, { exact: true })).toBeVisible();
      }
      await expect
        .poll(async () => (await shell.figures()).readable.length)
        .toBeGreaterThan(0);
      await expect(
        shell.main.locator('svg[viewBox="0 0 1000 400"]'),
      ).toBeVisible();
      // Then the reports with filters of their own, a drawing for each.
      await expect(
        shell.main.getByRole('listitem').getByRole('link'),
      ).toHaveText([
        'Fluxo de caixa',
        'Patrimônio',
        'Comparar gastos',
        'Painel',
      ]);
    });

    test('Relatórios goes to another month and comes back', async () => {
      await shell.goTo('reports');

      // It opens on the current month, which is as far forward as it goes.
      await expect(bar('janeiro')).toHaveAttribute('aria-pressed', 'true');
      await expect(
        shell.main
          .getByRole('group', { name: 'Meses' })
          .getByRole('button')
          .last(),
      ).toHaveAttribute('aria-pressed', 'true');
      const thisMonth = await books.reports();

      // The month is in the address and lit, and the figures are its own.
      await bar('dezembro').click();
      await expect(bar('dezembro')).toHaveAttribute('aria-pressed', 'true');
      await expect(page).toHaveURL(/\/reports\?month=2016-12$/);
      await expect(async () => {
        expect(await books.reports()).not.toEqual(thisMonth);
      }).toPass();
      await expect(
        shell.main.getByText('31 dez', { exact: true }),
      ).toBeVisible();

      await bar('janeiro').click();
      // Asked for nothing, the address says nothing.
      await expect(page).toHaveURL(/\/reports$/);
      await expect(async () => {
        expect(await books.reports()).toEqual(thisMonth);
      }).toPass();
    });

    test('the links of Relatórios open what they name', async () => {
      await shell.goTo('reports');
      await bar('dezembro').click();
      await expect(page).toHaveURL(/month=2016-12$/);

      for (const { name, route, title } of [
        {
          name: 'Fluxo de caixa',
          route: /\/reports\/cash-flow$/,
          title: 'Cash Flow',
        },
        {
          name: 'Comparar gastos',
          route: /\/reports\/spending$/,
          title: 'Monthly Spending',
        },
      ]) {
        // Each opens though nothing here has been to the dashboard first:
        // reached on its own address it used to wait for a widget it was
        // never going to get.
        await shell.main.getByRole('link', { name, exact: true }).click();
        await expect(page).toHaveURL(route);
        await expect(
          page.getByText(title, { exact: true }).first(),
        ).toBeVisible({ timeout: 45_000 });
        // Back is this page again, on the month it was left on.
        await page.goBack();
        await expect(page).toHaveURL(/\/reports\?month=2016-12$/);
        await shell.waitForPage('reports');
      }

      // The dashboard of widgets is one step away too.
      await shell.main.getByRole('link', { name: 'Painel' }).click();
      await expect(page).toHaveURL(/\/reports\/[\w-]+$/);
      await expect(
        page.getByText('Total Income (YTD)', { exact: true }).first(),
      ).toBeVisible({ timeout: 45_000 });
      await page.goBack();
      await shell.waitForPage('reports');
      await bar('janeiro').click();
      await expect(page).toHaveURL(/\/reports$/);
    });

    test('a classic report opens on its own address', async () => {
      // As a bookmark opens it: the address loaded whole, with nothing in
      // memory and no dashboard on the way. Each of these used to wait, for
      // good, on a widget it was never going to be handed.
      const report = page.getByTestId('reports-page');
      for (const name of ['summary', 'calendar', 'crossover', 'formula']) {
        await page.goto(`/reports/${name}`);
        await expect(page).toHaveURL(new RegExp(`/reports/${name}$`));
        // Waiting, the landmark held a spinner and not a word.
        await expect(async () => {
          const words = (await report.innerText()).replace(/\s+/g, ' ').trim();
          expect(words.length, `${name} draws its page`).toBeGreaterThan(30);
        }).toPass({ timeout: 60_000 });
      }

      // The application was started again four times: back on a V2 page, with
      // the file open, before the next test reads anything.
      await page.goto('/budget');
      await shell.waitForPage('budget');
    });

    test('privacy mode hides every amount on every page and gives them back', async () => {
      for (const name of V2_PAGES) {
        await shell.goTo(name);
        const before = await shell.settledFigures();
        expect(before.readable.length).toBeGreaterThan(0);
        expect(before.hidden).toBe(0);

        // Nothing readable and nothing spelled out in a label, with every
        // amount that stood alone still in its place, hidden. A sentence that
        // held one is said without it. A card that lands late can only add to
        // the count.
        const alone = before.readable.filter(
          text => !/\p{L}/u.test(text.replace('R$', '')),
        );
        await shell.setPrivacy(true);
        await expect
          .poll(() => shell.figures())
          .toMatchObject({ readable: [], labelled: [] });
        expect((await shell.figures()).hidden).toBeGreaterThanOrEqual(
          alone.length,
        );

        await shell.setPrivacy(false);
        await expect.poll(async () => (await shell.figures()).hidden).toBe(0);
        expect((await shell.figures()).readable).toEqual(
          expect.arrayContaining(before.readable),
        );
      }
    });

    test('privacy mode follows the navigation, and one amount can be looked at', async () => {
      await shell.goTo('home');
      await shell.setPrivacy(true);

      for (const name of V2_PAGES) {
        await shell.goTo(name);
        await expect
          .poll(async () => (await shell.figures()).hidden)
          .toBeGreaterThan(0);
        expect((await shell.figures()).readable).toEqual([]);
      }

      await shell.goTo('accounts');
      const { x, y } = await shell.hiddenFigurePosition();

      if (layout === 'desktop') {
        // Resting the pointer on an amount shows that one; moving off hides it.
        await page.mouse.move(x, y);
        await expect
          .poll(async () => (await shell.figures()).readable.length)
          .toBe(1);
        await page.mouse.move(0, 0);
      } else {
        // A tap shows that one; a second tap hides it again.
        await page.touchscreen.tap(x, y);
        await expect
          .poll(async () => (await shell.figures()).readable.length)
          .toBe(1);
        await page.touchscreen.tap(x, y);
      }
      await expect
        .poll(async () => (await shell.figures()).readable)
        .toEqual([]);
    });

    test('an amount printed outside the privacy filter is noticed', async () => {
      // The guard on the two tests above: if the way they read the page ever
      // stopped seeing amounts, they would pass on a page that leaks them.
      await shell.goTo('accounts');
      await shell.setPrivacy(true);
      await expect
        .poll(async () => (await shell.figures()).readable)
        .toEqual([]);

      await shell.main.first().evaluate(root => {
        const leak = document.createElement('span');
        leak.setAttribute('data-e2e-leak', '');
        leak.textContent = 'R$ 1.234,56';
        root.append(leak);
      });
      expect((await shell.figures()).readable).toEqual(['R$ 1.234,56']);

      await page.locator('[data-e2e-leak]').evaluate(leak => leak.remove());
      expect((await shell.figures()).readable).toEqual([]);
    });

    if (layout === 'mobile') {
      test('the top bar can be read whatever the appearance of the phone', async () => {
        // The application is dark on its own account: a phone set to light
        // changes nothing. Whatever colour a page paints its bar in, what is
        // drawn on it has to be read.
        const INSIDE = ['Back', 'Ocultar valores'];
        const BAR: Record<V2PageName, string[]> = {
          home: ['Ocultar valores', 'Mais'],
          spending: INSIDE,
          cards: INSIDE,
          accounts: [...INSIDE, 'Lançar à mão'],
          subscriptions: INSIDE,
          reports: INSIDE,
          budget: [
            ...INSIDE,
            'Menu da página de orçamento',
            'Mês anterior',
            'Ações do mês',
          ],
        };

        for (const colorScheme of ['light', 'dark'] as const) {
          await page.emulateMedia({ colorScheme });

          for (const name of V2_PAGES) {
            await shell.goTo(name);

            // 4.5:1 is what WCAG asks of text this size; the marks, which
            // need 3:1, are held to the same so nothing sits near the line.
            const off = await shell.topBarContrast(BAR[name]);
            for (const [what, ratio] of Object.entries(off)) {
              expect(
                ratio,
                `${what} on ${name}, ${colorScheme}`,
              ).toBeGreaterThanOrEqual(4.5);
            }

            // The eye stands on a lighter ground while privacy mode is on,
            // and is still an eye.
            await shell.setPrivacy(true);
            const on = await shell.topBarContrast(['Ocultar valores']);
            expect(
              on['Ocultar valores'],
              `the eye, on, on ${name}, ${colorScheme}`,
            ).toBeGreaterThanOrEqual(4.5);
            await shell.setPrivacy(false);
          }
        }

        await page.emulateMedia({ colorScheme: null });
      });

      test('the Budget and the menu give a finger something to hit', async () => {
        await shell.goTo('budget');

        const sizeOf = async (name: string | RegExp) => {
          const control = page.getByRole('button', { name }).first();
          await control.scrollIntoViewIfNeeded();
          const box = await control.boundingBox();
          if (!box) {
            throw new Error(`No control named ${String(name)} on screen.`);
          }
          return box;
        };

        // The bar, a group's line, and the two controls that span a row.
        for (const name of [
          'Menu da página de orçamento',
          'Mês anterior',
          'Ações do mês',
          'Próximo mês',
          'Ocultar valores',
          'Abrir menu do grupo Usual Expenses',
          'Recolher ou expandir o grupo Usual Expenses',
          'Abrir menu de saldo de Food',
        ]) {
          const box = await sizeOf(name);
          expect(box.height, name).toBeGreaterThanOrEqual(TOUCH_TARGET);
          expect(box.width, name).toBeGreaterThanOrEqual(TOUCH_TARGET);
        }

        // A row holds two controls one above the other: its name and its bar.
        const name = await sizeOf('Abrir menu da categoria Food');
        const plan = await sizeOf(/^Editar o orçamento de Food/);
        const arrow = await sizeOf('Ver as transações de Food');
        for (const box of [name, plan, arrow]) {
          expect(box.height).toBeGreaterThanOrEqual(TOUCH_TARGET);
          expect(box.width).toBeGreaterThanOrEqual(TOUCH_TARGET);
        }
        // Nothing is left between the two that a finger could land on.
        expect(plan.y - (name.y + name.height)).toBeLessThanOrEqual(0.5);

        // Everything Início and "Mais" hold is large enough to be hit.
        await shell.goTo('home');
        for (const button of await shell.start.places.getByRole('link').all()) {
          const box = await button.boundingBox();
          expect(box?.height).toBeGreaterThanOrEqual(2 * TOUCH_TARGET);
          expect(box?.width).toBeGreaterThanOrEqual(2 * TOUCH_TARGET);
        }
        await new MorePage(page).open();
        const tools = shell.main.getByRole('link');
        await expect(tools.first()).toBeVisible();
        for (const tool of await tools.all()) {
          const box = await tool.boundingBox();
          expect(box?.height).toBeGreaterThanOrEqual(TOUCH_TARGET);
          expect(box?.width).toBeGreaterThanOrEqual(TOUCH_TARGET);
        }
      });
    }

    if (layout === 'mobile') {
      // The pages lead into sheets and forms of the application's own, and a
      // phone is no less a phone there. These three were under the size: the
      // cross of every sheet at 30pt, the two actions of the account form and
      // the list's "no category" row at 28pt.
      test('what the pages open gives a finger something to hit', async () => {
        const sheet = page.getByRole('dialog');
        const close = sheet.getByRole('button', { name: 'Close' }).first();

        const expectFingerSized = async (control: Locator, what: string) => {
          await control.scrollIntoViewIfNeeded();
          const box = await control.boundingBox();
          if (!box) {
            throw new Error(`${what} is not on screen.`);
          }
          expect(box.height, what).toBeGreaterThanOrEqual(TOUCH_TARGET);
          expect(box.width, what).toBeGreaterThanOrEqual(TOUCH_TARGET);
        };

        // A sheet of the Budget, and the cross that closes it.
        await shell.goTo('budget');
        await page.getByRole('button', { name: 'Ações do mês' }).click();
        await expectFingerSized(close, 'the cross of a sheet');
        await close.click();
        await expect(sheet).toHaveCount(0);

        // The form that adds an account.
        await shell.goTo('accounts');
        await shell.main
          .getByRole('button', { name: 'Adicionar conta', exact: true })
          .click();
        for (const name of ['Cancel', 'Create']) {
          await expectFingerSized(
            sheet.getByRole('button', { name, exact: true }),
            name,
          );
        }
        await close.click();
        await expect(sheet).toHaveCount(0);

        // The list of categories the transaction form opens.
        await page
          .getByRole('button', { name: 'Lançar à mão', exact: true })
          .click();
        const form = page.getByTestId('transaction-form');
        await form.waitFor();
        // The form opens in its amount; its lists unlock once that is left.
        await form.getByTestId('amount-input').blur();
        await page.getByTestId('category-field').click();
        await expectFingerSized(
          sheet.getByRole('button', { name: 'Uncategorized', exact: true }),
          'the "no category" row',
        );
        await close.click();
        await expect(sheet).toHaveCount(0);

        // Left as it was found: nothing was entered.
        await page.getByRole('button', { name: 'Back' }).click();
        await shell.waitForPage('accounts');
      });
    }

    if (layout === 'mobile') {
      test('Relatórios gives a finger something to hit', async () => {
        await shell.goTo('reports');

        const months = shell.main
          .getByRole('group', { name: 'Meses' })
          .getByRole('button');
        await expect(months.first()).toBeVisible();
        for (const month of await months.all()) {
          const box = await month.boundingBox();
          // Six side by side and the way to more: a bar is as tall as it
          // needs to make up for its width.
          expect(box?.height).toBeGreaterThanOrEqual(2 * TOUCH_TARGET);
        }

        // A finger on the plot reads the day under it, below the line. Of the
        // current month there is only the first day to read, so: December.
        await bar('dezembro').click();
        await expect(
          shell.main.getByText('31 dez', { exact: true }),
        ).toBeVisible();
        await shell.settledFigures();
        const plot = shell.main.locator('svg[viewBox="0 0 1000 400"]');
        await plot.scrollIntoViewIfNeeded();
        const box = await plot.boundingBox();
        if (!box) {
          throw new Error('The chart is not on screen.');
        }
        await page.touchscreen.tap(
          box.x + box.width / 2,
          box.y + box.height / 2,
        );
        await expect(
          shell.main.getByText('16 dez', { exact: true }),
        ).toBeVisible();
        await expect(
          shell.main.getByText('31 dez', { exact: true }),
        ).toHaveCount(0);
        await bar('janeiro').click();
      });
    }

    test('an amount in the millions is still printed whole', async () => {
      // The one test that writes. A plan of R$ 1.234.567,89 reaches the
      // Budget's headline, its indicators, its group and its row.
      await shell.goTo('budget');
      if (layout === 'desktop') {
        const plan = shell.main.getByRole('textbox', {
          name: 'Planejado para Food',
          exact: true,
        });
        await plan.fill('1234567,89');
        await plan.press('Enter');
      } else {
        // The phone's keypad fills from the cents up.
        await page
          .getByRole('button', { name: /^Editar o orçamento de Food/ })
          .click();
        const dialog = page.getByRole('dialog', { name: 'Modal dialog' });
        const amount = dialog.getByTestId('amount-input');
        await amount.fill('123456789');
        await amount.blur();
        await dialog
          .getByRole('heading')
          .getByRole('button', { name: 'Close' })
          .click();
        await expect(dialog).toHaveCount(0);
      }
      // The month's plan, with the new amount in it.
      await expect(
        shell.main.getByText(/1\.237\.197,89/).first(),
      ).toBeVisible();

      for (const viewport of [VIEWPORTS[layout].viewport, NARROWER[layout]]) {
        await page.setViewportSize(viewport);

        for (const name of V2_PAGES) {
          await shell.goTo(name);
          await shell.settledFigures();
          expect(
            await shell.figuresOutOfBounds(),
            `${name} at ${viewport.width}×${viewport.height}`,
          ).toEqual([]);
        }
      }

      await page.setViewportSize(VIEWPORTS[layout].viewport);
    });
  });

  /**
   * The pages of a file nothing has been entered in. It has its own page: the
   * group above reads the test file, and this needs the opposite of one.
   */
  test.describe(`V2 pages with nothing on file (${layout})`, () => {
    let page: Page;
    let shell: V2Shell;

    test.beforeAll(async ({ browser }, testInfo) => {
      testInfo.setTimeout(120_000);

      page = await browser.newPage(VIEWPORTS[layout]);
      await page.goto('/');
      await new ConfigurationPage(page).startFresh();
      shell = new V2Shell(page, layout);
    });

    test.afterAll(async () => {
      await page?.close();
    });

    test('an empty file is said to be empty, and offers no month to go to', async () => {
      await shell.goTo('reports');

      // The figures are there and read nothing, rather than not arriving.
      await expect(async () => {
        expect(await new V2Books(shell).reports()).toEqual({
          income: 0,
          expenses: 0,
          net: 0,
        });
      }).toPass();
      await expect(
        shell.main.getByText('Nenhum gasto neste mês.'),
      ).toBeVisible();
      // Without a transaction there is no other month, and no chart.
      await expect(
        shell.main.getByRole('group', { name: 'Meses' }),
      ).toHaveCount(0);
      await expect(
        shell.main.locator('svg[viewBox="0 0 1000 400"]'),
      ).toHaveCount(0);

      // Every page says what it holds, and every zero is inside its box.
      for (const [name, note] of [
        ['spending', 'Nenhum gasto neste mês.'],
        ['cards', 'Um cartão ligado ao banco aparece aqui'],
        ['accounts', 'Adicione uma conta para começar'],
        ['subscriptions', 'Elas aparecem sozinhas'],
      ] satisfies Array<[V2PageName, string]>) {
        await shell.goTo(name);
        await expect(
          shell.main.getByText(note, { exact: false }),
          name,
        ).toBeVisible();
        expect(await shell.figuresOutOfBounds(), name).toEqual([]);
      }
    });
  });
}
