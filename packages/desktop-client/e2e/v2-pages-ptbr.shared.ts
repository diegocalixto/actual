/**
 * The V2 pages, read in Portuguese.
 *
 *   yarn workspace @actual-app/web run playwright test v2-pages-ptbr --browser=chromium
 *
 * `v2-pages` runs in the suite's default English and asserts what the pages
 * hold. This opens the same deterministic file in a pt-BR browser and asserts
 * what they are called: that the document declares its language, that the
 * navigation, the titles and the labels of each page are the product's
 * Portuguese, and that money and months are written the way pt-BR writes them.
 *
 * It needs no downloaded catalog. Every string it looks for is the fork's own
 * (`src/locale-overrides.ts`, or Portuguese at the source), which is the
 * point: a label renamed without its translation shows up here as English.
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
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

/** "R$ 1.234,56" or "−R$ 312.500,00": the symbol, a point per thousand, a comma. */
const BRL = /^−?R\$\s?\d{1,3}(\.\d{3})*,\d{2}$/;

type Destination = {
  name: string;
  route: string;
  title: string | RegExp;
  /** It is a row of the page "Mais", not an entry of the navigation. */
  isBehindMore?: boolean;
};

const DESTINATIONS: Destination[] = [
  { name: 'Início', title: 'Início', route: '/home' },
  { name: 'Gastos', title: 'Gastos', route: '/spending' },
  { name: 'Contas', title: 'Contas', route: '/accounts' },
  { name: 'Assinaturas', title: 'Assinaturas', route: '/subscriptions' },
  {
    name: 'Orçamento',
    title: 'Orçamento',
    route: '/budget',
    isBehindMore: true,
  },
  {
    name: 'Relatórios',
    title: /^Relatórios/,
    route: '/reports',
    isBehindMore: true,
  },
];

export function describeV2PagesInPortuguese(layout: V2Layout) {
  test.describe(`V2 pages in pt-BR (${layout})`, () => {
    test.describe.configure({ mode: 'serial' });

    let page: Page;
    let navigation: Locator;
    let main: Locator;
    let title: Locator;

    /** Goes to a page through the navigation and waits until it has loaded. */
    async function goTo(name: string) {
      const destination = DESTINATIONS.find(item => item.name === name);
      if (!destination) {
        throw new Error(`No destination is called ${name}`);
      }

      await navigation
        .getByRole('link', {
          name: destination.isBehindMore ? 'Mais' : name,
          exact: true,
        })
        .click();
      if (destination.isBehindMore) {
        // A row says its name and then what it is for.
        await main
          .getByRole('button', { name: new RegExp(`^${name} `) })
          .click();
      }

      await expect(page).toHaveURL(new RegExp(`${destination.route}(/|$)`));
      await expect(title).toHaveText(destination.title, { timeout: 45_000 });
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

      navigation = page.getByRole('navigation', { name: 'Principal' });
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

    test('the navigation names its pages in Portuguese', async () => {
      await expect(navigation.getByRole('link')).toHaveText([
        'Início',
        'Gastos',
        'Contas',
        'Assinaturas',
        'Mais',
      ]);
      for (const { name, isBehindMore } of DESTINATIONS) {
        await goTo(name);
        await expect(navigation.locator('[aria-current="page"]')).toHaveText(
          isBehindMore ? 'Mais' : name,
        );
      }
    });

    test('"Mais" says what each of its pages is for', async () => {
      await navigation.getByRole('link', { name: 'Mais', exact: true }).click();
      await expect(title).toHaveText('Mais');
      await expectLabels([
        'Acompanhar',
        'Revisar',
        'Relatórios',
        'Planejar',
        'Orçamento',
        'Agendamentos',
        'Aplicativo',
        'Configurações',
        'Avançado',
        'Favorecidos',
        'Regras',
        'Etiquetas',
      ]);
    });

    test('Início is labelled in Portuguese', async () => {
      await goTo('Início');

      await expectLabels([
        'Seu dinheiro, já sem os cartões',
        'nas contas',
        'Tudo classificado e conferido',
        // The month by its own name, as pt-BR writes it: the suite's clock
        // stands in January.
        'Janeiro',
        'Você gastou',
        'Ver gastos',
        'Próximas cobranças',
        'Últimos lançamentos',
      ]);
      await expect(main.getByText(/^Entrou\b/).first()).toBeVisible();
      await expect(main.getByText(/^(Sobrou|Faltou)\b/).first()).toBeVisible();
      await expectAbsent([
        'Overview',
        'Available balance',
        'To Budget',
        'This month',
        'Classified receipts',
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
      await expectLabels([
        'Janeiro',
        'Entrou',
        'Por categoria',
        'Categorias',
        'Lugares',
      ]);
      await main.getByRole('button', { name: 'Lugares' }).click();
      await expect(
        main.getByRole('heading', { level: 2, name: 'Por lugar' }),
      ).toBeVisible();

      await goTo('Assinaturas');
      await expectLabels(['Todo mês', 'Ativas']);
      await expect(main.getByText(/ por ano$/)).toBeVisible();
    });

    test('Budget is labelled in Portuguese', async () => {
      await goTo('Orçamento');

      await expectLabels([
        'A planejar',
        'Orçado',
        'Gasto categorizado',
        'Receitas − gasto',
      ]);
      if (layout === 'desktop') {
        await expectLabels(['Receitas', 'Por categoria', 'Disponível']);
        // The line under the band names the engine's figures for what they are.
        await expect(
          main.getByText(/^Números do orçamento por envelopes:/),
        ).toBeVisible();
        await expect(main.getByText('Janeiro de 2017')).toBeVisible();
      } else {
        await expectLabels(['do orçado']);
        await expect(
          page.getByRole('button', { name: 'Ações do mês' }),
        ).toHaveText(/Janeiro 2017/);
      }
      // "Planejado" and "Renda" were second names for "Orçado" and "Receitas";
      // "Saldo do mês" promised a balance the band's figure is not. (The bare
      // "Gasto" stays: it is the envelope list's column.)
      await expectAbsent([
        'Planejado',
        'Renda',
        'Atividade recente',
        'Saldo do mês',
      ]);
    });

    test('Accounts is labelled in Portuguese, and money is written in reais', async () => {
      await goTo('Contas');

      await expectLabels([
        'Tudo somado, já sem os cartões',
        'Fora das contas do dia a dia',
        'Lançada à mão',
        'Lançar à mão',
        'Todos os lançamentos',
        'Adicionar conta',
      ]);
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

      const balances = main
        .getByRole('group', { name: 'Contas', exact: true })
        .getByText(BRL);
      expect(await balances.count()).toBeGreaterThan(1);
    });

    test('Reports is labelled in Portuguese', async () => {
      await goTo('Relatórios');

      // One page in two arrangements: the phone lists the detailed reports
      // the desktop keeps behind the chart's menu.
      for (const card of [
        'Gastos por categoria',
        'Comparativo mensal',
        ...(layout === 'mobile' ? ['Relatórios detalhados'] : []),
      ]) {
        await expect(
          main.getByRole('heading', { level: 2, name: card, exact: true }),
        ).toBeVisible();
      }
      await expectLabels([
        'Receitas',
        'Gastos',
        // The tile's title, short, as the chart's legend names it too; the
        // strip under the tiles defines the figure.
        'Resultado',
        'Taxa de poupança',
        'Receitas, gastos e resultado',
        'Receitas (média)',
        'Gastos (média)',
        'Resultado (média)',
      ]);
      // The counting rules are stated in Portuguese, behind "Como calculamos",
      // which has to open them.
      const howWeCount = main.getByRole('button', { name: 'Como calculamos' });
      await expect(howWeCount).toHaveAttribute('aria-expanded', 'false');
      await howWeCount.click();
      await expect(howWeCount).toHaveAttribute('aria-expanded', 'true');
      await expect(main.getByText(/^Como esta página conta:/)).toBeVisible();
      if (layout === 'desktop') {
        await expect(
          page.getByRole('button', { name: 'Relatórios detalhados' }),
        ).toBeVisible();
      } else {
        await expectLabels([
          'Relatório de fluxo de caixa',
          'Relatório de patrimônio líquido',
          'Relatório de despesas',
          'Painel personalizado',
          'Abra um relatório com filtros próprios',
        ]);
      }
      // The period is named in Portuguese, and so is its menu.
      const period = page.getByRole('button', { name: /^Período: / });
      await expect(period).toHaveText('Este mês');
      await period.click();
      await expect(
        page.getByRole('menu').getByRole('button').first(),
      ).toHaveText('Este mês');
      await expect(
        page.getByRole('menu').getByRole('button').nth(1),
      ).toHaveText(/^[A-ZÇ][a-zç]+ de \d{4}$/);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menu')).toHaveCount(0);
      // A comparison names the month it is against, in lower case, and up to
      // which day while this one is still running.
      await expect(
        main.getByText(/^vs\. [a-zç]+ até dia 1$/).first(),
      ).toBeVisible();
      // A count of months takes the plural the language gives it.
      await expect(
        main.getByText(/^(Último 1 mês|Últimos \d+ meses)$/),
      ).toBeVisible();
      await expectAbsent([
        'Reports',
        'Income',
        'Expenses',
        'Net Result',
        'Savings Rate',
        'Classified receipts',
        'Spending',
        'Result of classified receipts',
        'Classified receipts, spending and result',
        'Total classified receipts',
        'Total spending',
        'Result of classified receipts for the period',
        'Income, Expenses & Net Result',
        'Total income',
        'Total expenses',
        'Total net result',
        'Top categories',
        'Where your money went',
        'Category',
        'Amount',
        '% of total',
        'Expenses by category',
        'Monthly comparison',
        'This month',
        'Detailed reports',
        'Cash flow report',
        'Net worth report',
        'Spending report',
        'Custom dashboard',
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

        for (const name of ['Nova transação', 'Importar', 'Filtrar']) {
          await expect(
            page.getByRole('button', { name, exact: true }).first(),
          ).toBeVisible();
        }
        await expect(page.getByPlaceholder('Buscar')).toBeVisible();
        await expectOnScreen(
          ['Data', 'Favorecido', 'Notas', 'Categoria', 'Saída', 'Entrada'],
          body,
        );
        await expectNowhere(
          ['Add New', 'Import', 'Filter', 'Date', 'Payee', 'Notes', 'Payment'],
          body,
        );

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

        await expectOnScreen(
          ['Favorecido', 'Categoria', 'Conta', 'Data', 'Confirmado', 'Notas'],
          form,
        );
        await expectNowhere(
          ['Payee', 'Category', 'Account', 'Date', 'Cleared', 'Notes'],
          form,
        );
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
        await expect(navigation).toBeVisible();
      }

      // A detailed report, from the Reports page.
      await goTo('Relatórios');
      if (layout === 'desktop') {
        await page
          .getByRole('button', { name: 'Relatórios detalhados' })
          .click();
        await page
          .getByRole('menu')
          .getByRole('button', { name: 'Relatório de fluxo de caixa' })
          .click();
      } else {
        await main
          .getByRole('button', { name: 'Relatório de fluxo de caixa' })
          .click();
      }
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

      // Back on a page with the navigation, as the next reader expects.
      await page.goBack();
      await expect(title).toHaveText(/^Relatórios/, { timeout: 45_000 });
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
      await page.getByRole('link', { name: 'Mais', exact: true }).click();
      await page
        .getByRole('main')
        .getByRole('button', { name: /^Orçamento / })
        .click();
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

      // The categories, as the Budget lists them.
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
