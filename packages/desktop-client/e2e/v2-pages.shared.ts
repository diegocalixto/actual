/**
 * The smoke suite of the V2 pages — Início, Gastos, Contas and Assinaturas in
 * the navigation, the Budget and the Reports behind "Mais" — shared by the
 * desktop and the phone layout:
 *
 *   yarn workspace @actual-app/web run playwright test v2-pages --browser=chromium
 *
 * `v2-pages.test.ts` runs it at 1440×900 and `v2-pages.mobile.test.ts` at
 * 428×926 with touch. It asserts what a person relies on rather than how a
 * page is built: that the navigation reaches each page, that the accounts,
 * categories and indicators of the test file are on it, that the balances add
 * up, that privacy mode leaves no amount readable, that a control is large
 * enough for the finger it is meant for, and that an amount is printed whole
 * however long it is.
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { ConfigurationPage } from './page-models/configuration-page';
import { MorePage } from './page-models/more-page';
import { toCents, V2Books } from './page-models/v2-books';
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
    test.describe.configure({ mode: 'serial' });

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

    test('the navigation reaches every page and says where one is', async () => {
      for (const name of V2_PAGES) {
        await shell.goTo(name);

        await expect(page).toHaveURL(new RegExp(`${shell.routeOf(name)}(/|$)`));
        await expect(shell.title).toHaveText(shell.titleOf(name));
        // What "Mais" leads to keeps it lit: one is still inside it.
        await expect(shell.currentDestination).toHaveText(shell.labelOf(name));
      }
    });

    test('Início shows what there is, the month and what just happened', async () => {
      // The figure Contas leads with is the one Início has to repeat.
      await shell.goTo('accounts');
      await shell.settledFigures();
      const { total } = await books.accounts([...ON_BUDGET, ...OFF_BUDGET]);

      await shell.goTo('home');
      await expect(async () => {
        expect((await books.home()).available).toBe(total);
      }).toPass();

      for (const section of [
        'Janeiro',
        'Próximas cobranças',
        'Últimos lançamentos',
      ]) {
        await expect(heading(section)).toBeVisible();
      }
      // With nothing to ask, it says so instead of saying nothing.
      await expect(
        shell.main.getByRole('list', { name: 'Avisos' }).getByRole('button'),
      ).toHaveText(['Tudo classificado e conferido']);
      // The accounts have a page of their own and are not listed twice.
      await expect(
        shell.main.getByText(ON_BUDGET[0], { exact: true }),
      ).toHaveCount(0);

      // A category of the month opens where its money is listed.
      await shell.main.getByRole('button', { name: /^Clothing/ }).click();
      await shell.waitForPage('spending');
      await expect(
        shell.main.getByRole('button', { name: /^Clothing/ }),
      ).toHaveAttribute('aria-expanded', 'true');
    });

    test('Gastos opens a category in place and steps to another month', async () => {
      await shell.goTo('spending');

      const category = (name: string) =>
        shell.main.getByRole('button', { name: new RegExp(`^${name}`) });
      await expect(category('Food')).toHaveAttribute('aria-expanded', 'false');
      await category('Food').click();
      await expect(category('Food')).toHaveAttribute('aria-expanded', 'true');
      // The shop the category's one purchase was made at.
      await expect(category('Online store')).toBeVisible();
      await category('Food').click();
      await expect(category('Online store')).toHaveCount(0);

      // The bars are the way back in time; the month is in the address.
      const january = await books.spending('Janeiro');
      await shell.main.getByRole('button', { name: /dezembro/i }).click();
      await expect(page).toHaveURL(/month=2016-12/);
      await expect(async () => {
        const december = await books.spending('Dezembro');
        expect(december.spent).toBeGreaterThan(january.spent);
        expect(december.left).toBe(december.income - december.spent);
      }).toPass();
    });

    test('Assinaturas adds up what it lists', async () => {
      await shell.goTo('subscriptions');

      await expect(heading('Ativas')).toBeVisible();
      const active = shell.main.getByRole('group', { name: 'Ativas' });
      const amounts = await active
        .getByRole('button')
        .getByText(/^R\$\s?[\d.]+,\d{2}$/)
        .allInnerTexts();
      expect(amounts.length).toBeGreaterThan(0);
      expect(await books.monthlyCharges()).toBe(
        amounts.reduce((sum, amount) => sum + toCents(amount), 0),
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
              name: `Orçado de ${category}`,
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
      const previous = page.getByRole('button', { name: 'Mês anterior' });
      const next = page.getByRole('button', { name: 'Próximo mês' });
      const month =
        layout === 'desktop'
          ? previous.locator('..')
          : page.getByRole('button', { name: 'Ações do mês' });
      const current = await month.innerText();

      await previous.click();
      await expect(month).not.toHaveText(current);
      await expect(categories.first()).toBeVisible();

      await next.click();
      await expect(month).toHaveText(current);
    });

    test('Contas lists every account once, and each list adds up', async () => {
      await shell.goTo('accounts');
      await shell.settledFigures();

      // Every account of the file, no other, and in two lists: what is there
      // for every day, and what is kept apart from it.
      const { total, onBudget, offBudget, balances } = await books.accounts([
        ...ON_BUDGET,
        ...OFF_BUDGET,
      ]);
      const sumOf = (names: string[]) =>
        names.reduce((sum, name) => sum + balances[name], 0);
      expect(onBudget).toBe(sumOf(ON_BUDGET));
      expect(offBudget).toBe(sumOf(OFF_BUDGET));
      // Only the money for every day leads the page.
      expect(total).toBe(onBudget);
      expect(total).not.toBe(0);

      // The minus leads the symbol, and is a minus: never "R$ -1,00".
      await expect(
        shell.main.getByRole('button', { name: /^Mortgage/ }),
      ).toContainText(/−R\$\s?312\.500,00/);
    });

    test('Reports shows the indicators and the charts', async () => {
      await shell.goTo('reports');

      // One page in two arrangements: the phone lists the detailed reports
      // the desktop keeps behind the chart's menu.
      for (const card of [
        'Expenses by category',
        'Monthly comparison',
        ...(layout === 'mobile' ? ['Detailed reports'] : []),
      ]) {
        await expect(
          shell.main.getByRole('heading', {
            level: 2,
            name: card,
            exact: true,
          }),
        ).toBeVisible();
      }
      for (const indicator of [
        'Classified receipts',
        'Spending',
        // Short in the tile, which gives its title one line; the full name is
        // on the chart's legend and the strip under the tiles defines it.
        'Result',
        'Savings Rate',
      ]) {
        await expect(
          shell.main.getByText(indicator, { exact: true }).first(),
        ).toBeVisible();
      }
      // The period has transactions, so the chart is drawn and not its
      // empty state.
      await expect(
        shell.main.getByText('Classified receipts, spending and result'),
      ).toBeVisible();
      await expect(
        shell.main.getByText('No transactions in this period.'),
      ).toHaveCount(0);
      // The phone no longer opens on the dashboard of widgets.
      await expect(page.getByTestId('reports-overview')).toHaveCount(0);

      await expect
        .poll(async () => (await shell.figures()).readable.length)
        .toBeGreaterThan(0);
      await expect(shell.main.locator('svg').first()).toBeVisible({
        timeout: 30_000,
      });
    });

    test('Reports steps between months, jumps to one and comes back', async () => {
      await shell.goTo('reports');

      const previous = page.getByRole('button', { name: 'Mês anterior' });
      const next = page.getByRole('button', { name: 'Próximo mês' });
      const period = page.getByRole('button', { name: /^Period: / });

      // It opens on the current month, which is as far forward as it goes.
      await expect(period).toHaveAttribute('data-month', '2017-01');
      await expect(period).toHaveText('This month');
      await expect(next).toBeDisabled();
      await expect(previous).toBeEnabled();
      const thisMonth = await shell.settledFigures();

      // A step back: the month is in the address and on the control, and the
      // figures are another month's.
      await previous.click();
      await expect(period).toHaveAttribute('data-month', '2016-12');
      await expect(period).toHaveText('Dezembro de 2016');
      await expect(page).toHaveURL(/\/reports\?month=2016-12$/);
      await expect(next).toBeEnabled();
      await expect(
        shell.main.getByText('1 dez – 31 dez de 2016', { exact: false }),
      ).toBeVisible();
      await expect
        .poll(async () => (await shell.settledFigures()).readable)
        .not.toEqual(thisMonth.readable);

      // Every indicator is now measured against the month before that one.
      await expect(
        shell.main.getByText('vs novembro', { exact: true }).first(),
      ).toBeVisible();

      // The menu lists the months there is something to show for, and the
      // first of them is the way back.
      await period.click();
      const months = page.getByRole('menu').getByRole('button');
      await expect(months.first()).toHaveText('This month');
      await expect(months.nth(1)).toHaveText('Dezembro de 2016');
      expect(await months.count()).toBeGreaterThan(2);
      await months.nth(2).click();
      await expect(period).toHaveAttribute('data-month', '2016-11');
      await expect(page.getByRole('menu')).toHaveCount(0);

      await period.click();
      await page
        .getByRole('menu')
        .getByRole('button', { name: 'This month', exact: true })
        .click();
      await expect(period).toHaveAttribute('data-month', '2017-01');
      // Asked for nothing, the address says nothing.
      await expect(page).toHaveURL(/\/reports$/);
      await expect
        .poll(async () => (await shell.settledFigures()).readable)
        .toEqual(thisMonth.readable);
    });

    test('the links of the Reports open what they name', async () => {
      await shell.goTo('reports');
      // December has more categories than a card opens on.
      await page.getByRole('button', { name: 'Mês anterior' }).click();
      await expect(
        page.getByRole('button', { name: /^Period: / }),
      ).toHaveAttribute('data-month', '2016-12');
      await shell.settledFigures();

      // The ring names the categories it is made of: five of them on a phone,
      // six on the desktop. December has six, so only the phone has more to
      // bring in — and only the phone offers to.
      const card = shell.main
        .getByRole('heading', { level: 2, name: 'Expenses by category' })
        .locator('xpath=ancestor::div[3]');
      // A row ends on its share of the total.
      const shares = card.getByText(/^\d+,\d%$/);
      const viewAll = card.getByRole('button', { name: 'View all categories' });
      if (layout === 'desktop') {
        await expect(shares).toHaveCount(6);
        await expect(viewAll).toHaveCount(0);
      } else {
        await viewAll.scrollIntoViewIfNeeded();
        await expect(viewAll).toHaveAttribute('aria-expanded', 'false');
        await expect(shares).toHaveCount(5);
        await viewAll.click();
        const fewer = card.getByRole('button', { name: 'Show fewer' });
        await expect(fewer).toHaveAttribute('aria-expanded', 'true');
        await expect(shares).toHaveCount(6);
        await fewer.click();
        await expect(shares).toHaveCount(5);
      }

      if (layout === 'desktop') {
        // The comparison's link is the cash-flow report — which opens, though
        // nothing here has been to the dashboard first: reached on its own
        // address it used to wait for a widget it was never going to get.
        await shell.main
          .getByRole('button', { name: 'View full comparison' })
          .click();
        await expect(page).toHaveURL(/\/reports\/cash-flow$/);
        await expect(
          page.getByTestId('reports-page').getByText('Cash Flow', {
            exact: true,
          }),
        ).toBeVisible({ timeout: 45_000 });
        // Back is this page again, on the month it was left on.
        await page.goBack();
        await expect(page).toHaveURL(/\/reports\?month=2016-12$/);
        await shell.waitForPage('reports');

        // The chart's menu names the four detailed reports.
        await page.getByRole('button', { name: 'Detailed reports' }).click();
        const reports = page.getByRole('menu').getByRole('button');
        await expect(reports).toHaveText([
          'Cash flow report',
          'Net worth report',
          'Spending report',
          'Custom dashboard',
        ]);
        await reports.nth(2).click();
        await expect(page).toHaveURL(/\/reports\/spending$/);
        await expect(
          page.getByTestId('reports-page').getByText('Monthly Spending', {
            exact: true,
          }),
        ).toBeVisible({ timeout: 45_000 });
        await page.goBack();
        await shell.waitForPage('reports');
      } else {
        // The phone lists them, each a row a finger can hit.
        const detailed = shell.main
          .getByRole('heading', { level: 2, name: 'Detailed reports' })
          .locator('xpath=ancestor::div[4]');
        const rows = detailed.getByRole('button');
        await expect(rows).toHaveText([
          'Cash flow report',
          'Net worth report',
          'Spending report',
          'Custom dashboard',
        ]);
        for (const row of await rows.all()) {
          await row.scrollIntoViewIfNeeded();
          expect((await row.boundingBox())?.height).toBeGreaterThanOrEqual(
            TOUCH_TARGET,
          );
        }

        // A detailed report opens — though nothing here has been to the
        // dashboard first: reached on its own address it used to wait for a
        // widget it was never going to get — and its own back button
        // returns here.
        await rows.first().click();
        await expect(page).toHaveURL(/\/reports\/cash-flow$/);
        await expect(shell.title).toHaveText('Cash Flow', { timeout: 45_000 });
        await page.getByRole('button', { name: 'Back' }).click();
        await shell.waitForPage('reports');

        // The dashboard the phone used to open on is one row away.
        await rows.nth(3).click();
        await expect(page.getByTestId('reports-overview')).toBeVisible({
          timeout: 45_000,
        });
        await page.goBack();
        await shell.waitForPage('reports');
      }

      // Left as it was found: the current month.
      const period = page.getByRole('button', { name: /^Period: / });
      if ((await period.getAttribute('data-month')) !== '2017-01') {
        await period.click();
        await page
          .getByRole('menu')
          .getByRole('button', { name: 'This month', exact: true })
          .click();
      }
      await expect(period).toHaveAttribute('data-month', '2017-01');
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
      test('the top bar can be read in a light and in a dark appearance', async () => {
        // A phone follows its owner's appearance and the application follows
        // the phone. Whatever ground a page paints its bar on, what is drawn
        // on it has to be read.
        const BAR = {
          home: ['Ocultar valores'],
          spending: ['Ocultar valores'],
          accounts: ['Ocultar valores'],
          subscriptions: ['Ocultar valores'],
          budget: [
            'Mês anterior',
            'Ações do mês',
            'Próximo mês',
            'Ocultar valores',
          ],
          reports: ['Ocultar valores'],
        } satisfies Record<V2PageName, string[]>;

        for (const colorScheme of ['light', 'dark'] as const) {
          await page.emulateMedia({ colorScheme });

          for (const name of V2_PAGES) {
            await shell.goTo(name);

            // 4.5:1 is what WCAG asks of text this size; the glyphs, which
            // need 3:1, are held to the same so nothing sits near the line.
            const off = await shell.topBarContrast(BAR[name]);
            for (const [what, ratio] of Object.entries(off)) {
              expect(
                ratio,
                `${what} on ${name}, ${colorScheme}`,
              ).toBeGreaterThanOrEqual(4.5);
            }

            // The eye is tinted while privacy mode is on, and still an eye.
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

        // A row is 58pt tall and holds two controls one above the other, so
        // each has half of it; and its chevron has every point of width the
        // row can give it without moving the balance.
        const name = await sizeOf('Abrir menu da categoria Food');
        const plan = await sizeOf(/^Editar o orçamento de Food/);
        const chevron = await sizeOf('Ver as transações de Food');
        expect(name.height).toBeGreaterThanOrEqual(28);
        expect(plan.height).toBeGreaterThanOrEqual(24);
        expect(chevron.width).toBeGreaterThanOrEqual(40);
        expect(chevron.height).toBeGreaterThanOrEqual(TOUCH_TARGET);
        // Nothing is left between the two that a finger could land on.
        expect(plan.y - (name.y + name.height)).toBeLessThanOrEqual(0.5);

        // Everything "Mais" holds is a row of at least that height.
        await new MorePage(page).open();
        const rows = shell.main.getByRole('button');
        await expect(rows.first()).toBeVisible();
        for (const row of await rows.all()) {
          const box = await row.boundingBox();
          expect(box?.height).toBeGreaterThanOrEqual(TOUCH_TARGET);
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
        await expect(shell.navigation).toBeVisible();
      });
    }

    if (layout === 'mobile') {
      test('the Reports give a finger something to hit', async () => {
        await shell.goTo('reports');

        for (const name of [
          'Mês anterior',
          'Próximo mês',
          /^Period: /,
          'Ocultar valores',
        ]) {
          const control = page.getByRole('button', { name }).first();
          const box = await control.boundingBox();
          expect(box?.height, String(name)).toBeGreaterThanOrEqual(
            TOUCH_TARGET,
          );
          expect(box?.width, String(name)).toBeGreaterThanOrEqual(TOUCH_TARGET);
        }

        // The months of the period's menu are rows of that height too.
        await page.getByRole('button', { name: /^Period: / }).click();
        const months = page.getByRole('menu').getByRole('button');
        await expect(months.first()).toBeVisible();
        for (const month of await months.all()) {
          expect((await month.boundingBox())?.height).toBeGreaterThanOrEqual(
            TOUCH_TARGET,
          );
        }
        await page.keyboard.press('Escape');
        await expect(page.getByRole('menu')).toHaveCount(0);

        // A finger on the plot reads the day under it, on the line above. Of
        // the current month there is only the first day to read, so: December.
        await page.getByRole('button', { name: 'Mês anterior' }).click();
        await expect(
          page.getByRole('button', { name: /^Period: / }),
        ).toHaveAttribute('data-month', '2016-12');
        // It opens on the month whole, not on the day the last one was at.
        await expect(
          shell.main.getByText('31 de dezembro de 2016', { exact: true }),
        ).toBeVisible();
        await shell.settledFigures();
        const plot = shell.main.locator('svg[viewBox="0 0 1000 420"]');
        await plot.scrollIntoViewIfNeeded();
        const box = await plot.boundingBox();
        if (!box) {
          throw new Error('The chart is not on screen.');
        }
        await page.touchscreen.tap(box.x + 2, box.y + box.height / 2);
        await expect(
          shell.main.getByText('1 de dezembro de 2016', { exact: true }),
        ).toBeVisible();
        await page.touchscreen.tap(
          box.x + box.width - 2,
          box.y + box.height / 2,
        );
        await expect(
          shell.main.getByText('31 de dezembro de 2016', { exact: true }),
        ).toBeVisible();
      });
    }

    test('an amount in the millions is still printed whole', async () => {
      // The one test that writes. A plan of R$ 1.234.567,89 reaches the
      // Budget's headline, its indicators, its group and its row.
      await shell.goTo('budget');
      if (layout === 'desktop') {
        const plan = shell.main.getByRole('textbox', {
          name: 'Orçado de Food',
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
   * The Reports of a file nothing has been entered in. It has its own page:
   * the group above reads the test file, and this needs the opposite of one.
   */
  test.describe(`V2 Reports with nothing to report (${layout})`, () => {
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

      // The indicators are there and read nothing, rather than not arriving.
      await expect(async () => {
        expect(await new V2Books(shell).reports()).toEqual({
          income: 0,
          expenses: 0,
          net: 0,
        });
      }).toPass();
      await expect(
        shell.main.getByText('0,0%', { exact: true }).first(),
      ).toBeVisible();

      if (layout === 'mobile') {
        // The phone says it in words, once, where the chart would be.
        await expect(
          shell.main.getByText('No transactions in this period.'),
        ).toBeVisible();
        await expect(
          shell.main.getByText('Classified receipts, spending and result'),
        ).toHaveCount(0);
        await expect(
          shell.main.getByRole('heading', {
            level: 2,
            name: 'Expenses by category',
          }),
        ).toHaveCount(0);
        // With no plot there is no scale either: every amount left is a zero.
        for (const figure of (await shell.settledFigures()).readable) {
          expect(figure, figure).toMatch(/^R\$\s?0,00$/);
        }
      } else {
        // The desktop keeps its plot, empty, on the scale it gives a period
        // nothing has happened in — and names the list it cannot draw.
        await expect(
          shell.main.getByText('No spending to break down.'),
        ).toBeVisible();
      }
      await expect(shell.main.getByText(/^(Carregando|Loading)\b/)).toHaveCount(
        0,
      );

      // Without a transaction there is no earlier month, and none later.
      await expect(
        page.getByRole('button', { name: 'Mês anterior' }),
      ).toBeDisabled();
      await expect(
        page.getByRole('button', { name: 'Próximo mês' }),
      ).toBeDisabled();
      const period = page.getByRole('button', { name: /^Period: / });
      await expect(period).toHaveText('This month');
      await period.click();
      await expect(page.getByRole('menu').getByRole('button')).toHaveText([
        'This month',
      ]);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menu')).toHaveCount(0);

      // A row of zeros is still a row of amounts: each inside its box.
      expect(await shell.figuresOutOfBounds()).toEqual([]);
    });
  });
}
