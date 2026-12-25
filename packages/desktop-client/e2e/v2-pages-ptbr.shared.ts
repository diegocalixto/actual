/**
 * The V2 pages, read in Portuguese.
 *
 *   yarn workspace @actual-app/web run playwright test v2-pages-ptbr --browser=chromium
 *
 * `v2-pages` runs in the suite's default English and asserts what the pages
 * hold. This opens the same deterministic file in a pt-BR browser and asserts
 * what they are called: that the document declares its language, that the ways
 * about, the titles and the labels of each page are the product's Portuguese,
 * and that money and months are written the way pt-BR writes them.
 *
 * It needs no downloaded catalog. Every string it looks for is the fork's own
 * (`src/locale-overrides.ts`, or Portuguese at the source), which is the
 * point: a label renamed without its translation shows up here as English.
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { MorePage } from './page-models/more-page';
import type { MoreDestination } from './page-models/more-page';
import { StartPage } from './page-models/start-page';
import type { Place } from './page-models/start-page';
import { V2Ledger } from './page-models/v2-ledger';
import type { V2Layout } from './page-models/v2-shell';

const CONTEXTS = {
  desktop: { viewport: { width: 1440, height: 900 }, locale: 'pt-BR' },
  mobile: {
    viewport: { width: 428, height: 926 },
    hasTouch: true,
    isMobile: true,
    locale: 'pt-BR',
  },
};

/** "1.234,56" or "−312.500,00": a point per thousand and a comma. */
const AMOUNT = /^(−?R\$\s?)?−?\d{1,3}(\.\d{3})*,\d{2}$/;

/** The six buttons of Início. */
const PLACES: Array<{ name: Place; route: string }> = [
  { name: 'Gastos', route: '/spending' },
  { name: 'Cartões', route: '/cards' },
  { name: 'Contas', route: '/accounts' },
  { name: 'Assinaturas', route: '/subscriptions' },
  { name: 'Extrato', route: '/accounts/all' },
  { name: 'Relatórios', route: '/reports' },
];

/** What "Mais" leads to, and the title each opens on. */
const TOOLS: Array<{ name: MoreDestination; route: string }> = [
  { name: 'Revisar', route: '/review' },
  { name: 'Orçamento', route: '/budget' },
  { name: 'Agendamentos', route: '/schedules' },
  { name: 'Bancos', route: '/bank-sync' },
  { name: 'Favorecidos', route: '/payees' },
  { name: 'Regras', route: '/rules' },
  { name: 'Etiquetas', route: '/tags' },
  { name: 'Configurações', route: '/settings' },
];

export function describeV2PagesInPortuguese(layout: V2Layout) {
  test.describe(`V2 pages in pt-BR (${layout})`, () => {
    test.describe.configure({ mode: 'serial' });

    let page: Page;
    let start: StartPage;
    let more: MorePage;
    let main: Locator;
    let title: Locator;

    /** Goes to a page the way a person does and waits until it has loaded. */
    async function goTo(name: Place | MoreDestination) {
      const place = PLACES.find(item => item.name === name);
      const tool = TOOLS.find(item => item.name === name);
      if (place) {
        await start.goTo(place.name);
      } else if (tool) {
        await more.goTo(tool.name);
      }

      await expect(page).toHaveURL(new RegExp(`${(place ?? tool)?.route}$`));
      await waitToLoad(name);
    }

    async function waitToLoad(name: string) {
      await expect(title).toHaveText(name, { timeout: 45_000 });
      await expect(main.getByText(/^(Carregando|Loading)\b/)).toHaveCount(0, {
        timeout: 30_000,
      });
    }

    /** Every label is on the page, written exactly so. */
    async function expectLabels(labels: string[]) {
      for (const label of labels) {
        await expect(
          main.getByText(label, { exact: true }).first(),
          `"${label}" is on the page`,
        ).toBeVisible();
      }
    }

    /**
     * None of these is on the page: the English a label was translated from,
     * or a second name the product had for the same thing.
     */
    async function expectAbsent(labels: string[]) {
      for (const label of labels) {
        await expect(
          main.getByText(label, { exact: true }),
          `"${label}" is not on the page`,
        ).toHaveCount(0);
      }
    }

    test.beforeAll(async ({ browser }, testInfo) => {
      // Building the test file is most of the group's cost.
      testInfo.setTimeout(120_000);

      page = await browser.newPage(CONTEXTS[layout]);
      await page.goto('/');
      await page
        .getByRole('button', { name: 'Experimentar a demonstração' })
        .click();

      start = new StartPage(page);
      more = new MorePage(page);
      main = page.getByRole('main');
      title = page.getByRole('heading', { level: 1 });
      await expect(title).toHaveText('Início', { timeout: 90_000 });
    });

    test.afterAll(async () => {
      await page?.close();
    });

    test('the document says it is written in Portuguese', async () => {
      await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    });

    test('every way about is named in Portuguese', async () => {
      await start.open();
      const buttons = await start.places.getByRole('link').allInnerTexts();
      expect(buttons.map(text => text.split('\n')[0])).toEqual(
        PLACES.map(({ name }) => name),
      );
      if (layout === 'desktop') {
        await expect(start.rail).toHaveAttribute('aria-label', 'Principal');
        await expect(start.rail.getByRole('link')).toHaveText([
          'Início',
          ...PLACES.map(({ name }) => name),
          'Mais',
        ]);
      }

      await more.open();
      await expect(main.getByRole('link')).toHaveText(
        TOOLS.map(({ name }) => name),
      );
    });

    test('every tool opens under its own name', async () => {
      for (const { name } of TOOLS) {
        await goTo(name);
      }
    });

    test('Início is labelled in Portuguese', async () => {
      await start.open();

      await expect(
        main.getByRole('group', { name: 'Seu dinheiro, já sem os cartões' }),
      ).toBeVisible();
      if (layout === 'desktop') {
        // The month by its own name, as pt-BR writes it: the suite's clock
        // stands in January.
        await expectLabels(['Janeiro', 'A seguir']);
      }
      await expectAbsent([
        'Overview',
        'Available balance',
        'To Budget',
        'This month',
        'Spending',
        'Accounts',
        'Recent activity',
        // Names earlier versions of the page gave the same figures.
        'Saldo nas contas',
        'Receitas classificadas',
        'Gastos do mês',
        'Transações recentes',
      ]);
    });

    test('Gastos and Assinaturas are labelled in Portuguese', async () => {
      await goTo('Gastos');
      await expectLabels(['Onde']);
      await expect(
        main.getByRole('button', { name: /^janeiro: R\$ / }),
      ).toBeVisible();
      await expect(
        main.getByRole('button', { name: /^dezembro: R\$ / }),
      ).toBeVisible();

      await goTo('Assinaturas');
      await expectAbsent(['Subscriptions', 'Monthly', 'Active']);
    });

    test('Budget is labelled in Portuguese', async () => {
      await goTo('Orçamento');

      const head = page.getByTestId('plan-head');
      await expect(head.getByText(/^\d+% do planejado$/)).toBeVisible();
      await expect(head.getByText('A planejar', { exact: true })).toBeVisible();
      if (layout === 'desktop') {
        await expectLabels(['Planejado', 'Gasto', 'Sobra']);
        await expect(page.getByTestId('budget-month')).toHaveText(
          'Janeiro de 2017',
        );
      } else {
        await expect(
          page.getByRole('button', { name: 'Ações do mês' }),
        ).toHaveText(/Janeiro 2017/);
      }
      // Second names the product had for the same figures.
      await expectAbsent(['Orçado', 'Renda', 'Saldo do mês']);
    });

    test('Accounts is labelled in Portuguese, and money is written as pt-BR writes it', async () => {
      await goTo('Contas');

      await expectLabels(['Fora do dia a dia', 'Adicionar conta']);
      await expect(
        page.getByRole('button', { name: 'Lançar à mão' }),
      ).toBeVisible();
      await expectAbsent([
        'Accounts',
        'Total balance',
        'On budget',
        'Off budget',
        'Add account',
        // Names earlier versions of the page gave the same figures.
        'Saldo total',
        'No orçamento',
        'Fora do orçamento',
      ]);

      const balances = main.getByRole('button').getByText(AMOUNT);
      expect(await balances.count()).toBeGreaterThan(1);
    });

    test('Reports is labelled in Portuguese', async () => {
      await goTo('Relatórios');

      await expectLabels([
        'Entrou',
        'Saiu',
        'Fluxo de caixa',
        'Patrimônio',
        'Comparar gastos',
        'Painel',
      ]);
      // A month says how it went in the name of its bar.
      await expect(
        main.getByRole('button', {
          name: /^dezembro: entrou R\$ [\d.]+, saiu R\$ [\d.]+$/,
        }),
      ).toBeVisible();
      await expectAbsent([
        'Reports',
        'Income',
        'Expenses',
        'Net Result',
        'Savings Rate',
        'Spending',
        'Result',
        'This month',
        'Cash Flow',
        'Net Worth',
      ]);
    });

    // The pages lead into the application's older screens. Their text is the
    // upstream catalog's to translate, and a checkout that never downloaded it
    // used to show them in English one tap away from a Portuguese page.
    test('what the pages open is in Portuguese too', async () => {
      /** Each of these is on the screen, written exactly so. */
      async function expectOnScreen(labels: string[], within: Locator) {
        for (const label of labels) {
          await expect(
            within.getByText(label, { exact: true }).first(),
            `"${label}" is on the screen`,
          ).toBeVisible();
        }
      }

      /** None of these is: the English each was translated from. */
      async function expectNowhere(labels: string[], within: Locator) {
        for (const label of labels) {
          await expect(
            within.getByText(label, { exact: true }),
            `"${label}" is not on the screen`,
          ).toHaveCount(0);
        }
      }

      const body = page.locator('body');

      if (layout === 'desktop') {
        // The register of an account, where a transaction is entered.
        await goTo('Contas');
        await main.getByRole('button', { name: /^Bank of America / }).click();
        await page.getByTestId('transaction-table').waitFor();

        for (const name of ['Nova transação', 'Reconciliar', 'Filtros']) {
          await expect(
            page.getByRole('button', { name, exact: true }).first(),
          ).toBeVisible();
        }
        await expect(page.getByPlaceholder('Buscar')).toBeVisible();
        await expectOnScreen(
          ['Data', 'Favorecido', 'Categoria', 'Saída', 'Entrada'],
          body,
        );
        await expectNowhere(['Date', 'Payee', 'Category', 'Payment'], body);

        // Its list of payees, with a name nobody has.
        await page.getByRole('button', { name: 'Nova transação' }).click();
        const payee = page
          .getByTestId('new-transaction')
          .getByTestId('row')
          .getByTestId('payee');
        await payee.click();
        await payee.getByRole('textbox').pressSequentially('zq');
        await expectOnScreen(
          ['Criar favorecido "zq"', 'Fazer transferência'],
          page.getByTestId('autocomplete'),
        );
        await page.keyboard.press('Escape');
        await page.getByTestId('cancel-button').click();
      } else {
        // The form a transaction is entered on.
        await goTo('Contas');
        await page
          .getByRole('button', { name: 'Lançar à mão', exact: true })
          .click();
        const form = page.getByTestId('transaction-form');
        await form.waitFor();
        // The form opens in its amount; its lists unlock once that is left.
        await form.getByTestId('amount-input').blur();

        // A drawing says what each line is for; whoever does not see it is
        // told by its name.
        for (const name of ['Favorecido', 'Categoria', 'Conta']) {
          await expect(
            form.getByRole('button', { name: new RegExp(`^${name}:`) }),
          ).toBeVisible();
        }
        for (const name of ['Data', 'Notas']) {
          await expect(form.getByLabel(name, { exact: true })).toBeVisible();
        }
        await expectOnScreen(['Confirmado'], form);
        await expectNowhere(['Cleared', 'Select a category'], form);
        await expect(
          form.getByPlaceholder('Adicionar uma nota (opcional)'),
        ).toBeVisible();

        // Its list of payees: the choice above it, and how it is left.
        await page.getByTestId('payee-field').click();
        const list = page.getByRole('dialog');
        await expect(
          list.getByRole('button', { name: 'Transferência', exact: true }),
        ).toBeVisible();
        await list.getByRole('button', { name: 'Fechar' }).click();
        await expect(list).toHaveCount(0);

        await page.getByRole('button', { name: 'Voltar' }).click();
        await waitToLoad('Contas');
      }

      // A detailed report, from the Reports page.
      await goTo('Relatórios');
      await main.getByRole('link', { name: 'Fluxo de caixa' }).click();
      await expect(page).toHaveURL(/\/reports\/cash-flow$/);
      await expect(
        body.getByText('Fluxo de caixa', { exact: true }).first(),
      ).toBeVisible({ timeout: 45_000 });
      await expectOnScreen(
        ['Receitas:', 'Despesas:', 'Transferências:', 'Ocultar saldo'],
        body,
      );
      await expectNowhere(
        ['Cash Flow', 'Income:', 'Expenses:', 'Transfers:', 'Hide balance'],
        body,
      );

      await page.goBack();
      await waitToLoad('Relatórios');
    });
  });

  /**
   * A file of one's own, as the application hands it over. It is not empty: it
   * has a name, three groups and seven categories, all the application's
   * words and all of them English in the file. They are read in Portuguese —
   * and stay English in the file, because the translation is made where they
   * are shown and nothing rewrites what is stored.
   */
  test.describe(`A new file in pt-BR (${layout})`, () => {
    /** What the file itself holds, read past everything the pages translate. */
    type FileWindow = {
      $q: (table: string) => { select: (fields: string[]) => unknown };
      $query: (query: unknown) => Promise<{
        data: Array<{ name: string; hidden: number | boolean }>;
      }>;
    };

    let page: Page;

    const stored = async (table: 'categories' | 'category_groups') =>
      await page.evaluate(async from => {
        // On `window` by the application's own doing.
        const file = window as unknown as FileWindow;
        const { data } = await file.$query(
          file.$q(from).select(['name', 'hidden']),
        );
        return data;
      }, table);

    test.beforeAll(async ({ browser, baseURL }, testInfo) => {
      testInfo.setTimeout(120_000);

      const app = new URL(baseURL ?? 'http://localhost:3002');
      page = await browser.newPage({
        ...CONTEXTS[layout],
        // The phone's test hides a group. Whatever it writes stays here:
        // everything but the application's own host goes to a dead port.
        proxy: { server: 'http://127.0.0.1:9', bypass: app.hostname },
      });
      await page.goto('/');
      await page.getByRole('button', { name: 'Criar meu orçamento' }).click();
      const title = page.getByRole('heading', { level: 1 });
      await expect(title).toHaveText('Início', { timeout: 90_000 });
      // The Budget is where every category of the file is listed.
      await new MorePage(page).goTo('Orçamento');
      await expect(title).toHaveText('Orçamento');
    });

    test.afterAll(async () => {
      await page?.close();
    });

    test('the file and what it ships with are named in Portuguese, and stored as shipped', async () => {
      const main = page.getByRole('main');

      // The name the file was given, in a profile with no server to sync to.
      const profile = await new V2Ledger(page).profile();
      expect(profile.serverUrl, 'no sync server').toBeNull();
      expect(profile.files).toEqual([
        expect.objectContaining({ name: 'Minhas finanças', isSynced: false }),
      ]);

      // The categories, as the Budget lists them once it is asked to: nobody
      // planned this month yet.
      await page.getByRole('button', { name: 'Planejar à mão' }).click();
      for (const name of [
        'Alimentação',
        'Geral',
        'Contas fixas',
        'Contas variáveis',
        'Poupança',
      ]) {
        await expect(
          main.getByText(name, { exact: true }).first(),
          `"${name}" is on the page`,
        ).toBeVisible();
      }
      for (const name of ['Food', 'General', 'Bills', 'Savings']) {
        await expect(
          main.getByText(name, { exact: true }),
          `"${name}" is not on the page`,
        ).toHaveCount(0);
      }

      // And as the file has them.
      const categories = await stored('categories');
      expect(categories.map(category => category.name).sort()).toEqual(
        [
          'Bills',
          'Bills (Flexible)',
          'Food',
          'General',
          'Income',
          'Savings',
          'Starting Balances',
        ].sort(),
      );
      const groups = await stored('category_groups');
      expect(groups.map(group => group.name).sort()).toEqual(
        ['Income', 'Investments and Savings', 'Usual Expenses'].sort(),
      );
    });

    if (layout === 'mobile') {
      test('hiding a group it ships with does not write the translation into the file', async () => {
        // Hiding sends the whole group back to the file — under the name the
        // file has for it, not the one it was shown under.
        await page.getByRole('button', { name: 'Planejar à mão' }).click();
        await expect(
          page.getByTestId('category-group-name').first(),
        ).toHaveText('Despesas do dia a dia');
        await page
          .getByRole('button', {
            name: 'Abrir menu do grupo Despesas do dia a dia',
          })
          .click();
        await page
          .getByRole('dialog')
          .getByRole('button', { name: 'Menu', exact: true })
          .click();
        await page
          .getByRole('menu')
          .getByRole('button', { name: 'Ocultar', exact: true })
          .click();

        await expect(async () => {
          const groups = await stored('category_groups');
          const hidden = groups.filter(group => Boolean(group.hidden));
          expect(hidden.map(group => group.name)).toEqual(['Usual Expenses']);
        }).toPass();
        const names = (await stored('category_groups')).map(g => g.name);
        expect(names).not.toContain('Despesas do dia a dia');
      });
    }
  });
}
