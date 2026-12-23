import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { app as accountsApp } from '#server/accounts/app';
import * as db from '#server/db';
import { loadMappings } from '#server/db/mappings';
import { runHandler } from '#server/mutators';
import { app as schedulesApp } from '#server/schedules/app';
import * as sheet from '#server/sheet';
import { loadRules } from '#server/transactions/transaction-rules';
import {
  cardPurchase,
  COMPANY,
  moneySent,
  OWNER,
} from '#shared/autopilot/test-helpers';

import { app } from './app';

/**
 * The plan is tested on its own, over plain objects. These cover what the
 * plan cannot: that a real file reads into it, that what it decides is what
 * ends up stored, that a second run finds nothing left to do, and that every
 * action can be taken back.
 *
 * The clock is frozen at 2017-01-01 under test.
 */

type Stored = {
  id: string;
  account: string;
  amount: number;
  payee: string | null;
  category: string | null;
  transfer_id: string | null;
};

const run = () => runHandler(app.handlers['autopilot-run'], {});
const status = () => runHandler(app.handlers['autopilot-status']);

async function stored(id: string): Promise<Stored | null> {
  return db.first<Stored>(
    'SELECT id, account, amount, payee, category, transfer_id FROM v_transactions WHERE id = ?',
    [id],
  );
}

async function payeeName(id: string): Promise<string | null> {
  const row = await db.first<{ name: string }>(
    `SELECT p.name FROM v_transactions t JOIN v_payees p ON p.id = t.payee
      WHERE t.id = ?`,
    [id],
  );
  return row?.name ?? null;
}

async function balanceOf(account: string): Promise<number> {
  const row = await db.first<{ total: number }>(
    'SELECT SUM(amount) AS total FROM v_transactions WHERE account = ? AND is_parent = 0',
    [account],
  );
  return row?.total ?? 0;
}

async function deliver(
  id: string,
  account: string,
  date: string,
  amount: number,
  printed: string,
  raw: Record<string, string | number | boolean>,
  changes: Record<string, unknown> = {},
) {
  const payee = await db.insertPayee({ name: printed });
  await db.insertTransaction({
    id,
    account,
    date,
    amount,
    payee,
    imported_payee: printed,
    imported_id: `banco-${id}`,
    cleared: raw.booked !== false,
    raw_synced_data: JSON.stringify({
      booked: true,
      description: printed,
      amount: amount / 100,
      ...raw,
    }),
    ...changes,
  });
}

async function linkBank(account: string, balance: number) {
  await db.update('accounts', {
    id: account,
    account_sync_source: 'pluggyai',
    balance_current: balance,
  });
}

describe('piloto automático num arquivo de verdade', () => {
  let conta: string;
  let cartao: string;

  beforeEach(async () => {
    await global.emptyDatabase()();
    await sheet.loadSpreadsheet(db);
    await db.insertCategoryGroup({ id: 'g', name: 'Gastos', is_income: 0 });
    await db.insertCategoryGroup({ id: 'r', name: 'Receitas', is_income: 1 });
    for (const [id, name] of [
      ['combustivel', 'Combustível'],
      ['compras', 'Compras diversas'],
      ['restaurantes', 'Restaurantes e bares'],
    ]) {
      await db.insertCategory({ id, name, cat_group: 'g', is_income: 0 });
    }
    await db.insertCategory({
      id: 'inicial',
      name: 'Starting Balances',
      cat_group: 'r',
      is_income: 1,
    });

    conta = await accountsApp.handlers['account-create']({
      name: 'Azul Conta',
      balance: 10000,
    });
    cartao = await accountsApp.handlers['account-create']({
      name: 'Azul Cartão',
      balance: 0,
    });

    await deliver(
      'gasolina',
      cartao,
      '2016-12-20',
      -20000,
      'EC *SHELLBOXCAMPINASBRA',
      cardPurchase('19050001', 5172),
    );
    await deliver(
      'folhas',
      cartao,
      '2016-12-21',
      -3000,
      'QUATRO FOLHAS',
      cardPurchase('08000000'),
    );
    await deliver(
      'pagou',
      conta,
      '2016-12-26',
      -50000,
      'Fatura Paga Azul',
      moneySent('05100000', OWNER, COMPANY, 'OUTROS'),
    );
    await deliver(
      'recebeu',
      cartao,
      '2016-12-26',
      50000,
      'Pagamento recebido',
      {
        categoryId: '05100000',
        operationType: 'PAGAMENTO_FATURA',
      },
    );
    await deliver(
      'de-novo',
      cartao,
      '2016-12-27',
      50000,
      'PAGAMENTO COM SALDO',
      {
        categoryId: '05000000',
        booked: false,
      },
    );
    await linkBank(conta, 950000);
    await linkBank(cartao, 27000);
  });
  afterEach(global.emptyDatabase());

  it('liga, limpa, classifica e registra', async () => {
    expect(await run()).toMatchObject({
      linked: 1,
      duplicates: 1,
      categorized: 2,
      questions: 1,
    });

    const [pagou, recebeu] = [await stored('pagou'), await stored('recebeu')];
    expect(pagou).toMatchObject({ transfer_id: 'recebeu', category: null });
    expect(recebeu).toMatchObject({ transfer_id: 'pagou', category: null });
    expect(await payeeName('pagou')).toBe('Azul Cartão');
    expect(await payeeName('recebeu')).toBe('Azul Conta');

    expect(await stored('de-novo')).toBeNull();
    expect(await balanceOf(cartao)).toBe(27000);

    expect((await stored('gasolina'))?.category).toBe('combustivel');
    expect(await payeeName('gasolina')).toBe('Shell Box');

    const { runs, questions, isPending } = await status();
    expect(isPending).toBe(false);
    expect(runs).toHaveLength(1);
    expect(runs[0].items.map(item => item.type).sort()).toEqual([
      'categorize',
      'categorize',
      'link',
      'payees',
      'removeDuplicate',
    ]);
    expect(questions).toEqual([
      expect.objectContaining({ name: 'Quatro Folhas', isApplied: true }),
    ]);
  });

  it('não tem mais nada a fazer na segunda vez', async () => {
    await run();
    expect(await run()).toEqual({
      linked: 0,
      expected: 0,
      settled: 0,
      duplicates: 0,
      categorized: 0,
      named: 0,
      openings: 0,
      reminders: 0,
      questions: 1,
    });
    expect((await status()).runs).toHaveLength(1);
  });

  it('aprende a resposta e para de perguntar', async () => {
    await run();
    const [question] = (await status()).questions;
    await runHandler(app.handlers['autopilot-answer'], {
      key: question.key,
      isPlace: question.name !== null,
      category: 'restaurantes',
      transactionIds: question.transactionIds,
    });
    expect((await stored('folhas'))?.category).toBe('restaurantes');
    expect((await status()).questions).toEqual([]);

    await deliver(
      'folhas-2',
      cartao,
      '2016-12-30',
      -4000,
      'QUATRO FOLHASSAO PAULOBRA',
      cardPurchase('08000000'),
    );
    await run();
    expect((await stored('folhas-2'))?.category).toBe('restaurantes');
    expect((await status()).questions).toEqual([]);
  });

  it('desfaz cada coisa e não a refaz', async () => {
    const before = {
      conta: await balanceOf(conta),
      cartao: await balanceOf(cartao),
    };
    await run();
    const [{ at, items }] = (await status()).runs;
    for (const [index, item] of items.entries()) {
      expect(
        await runHandler(app.handlers['autopilot-undo'], { at, index }),
      ).toBe(item.type !== 'payees');
    }

    expect((await stored('pagou'))?.transfer_id).toBeNull();
    expect((await stored('recebeu'))?.transfer_id).toBeNull();
    expect((await stored('de-novo'))?.amount).toBe(50000);
    expect((await stored('gasolina'))?.category).toBeNull();
    expect(await balanceOf(conta)).toBe(before.conta);
    expect(await balanceOf(cartao)).toBe(before.cartao);

    expect(await run()).toMatchObject({
      linked: 0,
      expected: 0,
      duplicates: 0,
      categorized: 0,
    });
  });

  it('desfaz uma vez só', async () => {
    await run();
    const [{ at, items }] = (await status()).runs;
    const index = items.findIndex(item => item.type === 'categorize');
    const undo = () =>
      runHandler(app.handlers['autopilot-undo'], { at, index });
    expect(await undo()).toBe(true);
    expect(await undo()).toBe(false);
  });

  it('anota o pagamento a caminho e o troca quando o cartão o lista', async () => {
    await deliver(
      'pagou-2',
      conta,
      '2016-12-31',
      -7000,
      'Fatura Paga Azul',
      moneySent('05100000', OWNER, COMPANY, 'OUTROS'),
    );
    expect(await run()).toMatchObject({ expected: 1 });
    const expected = (await stored('pagou-2'))?.transfer_id;
    expect(expected).toBeTruthy();
    expect(await balanceOf(cartao)).toBe(34000);

    await deliver(
      'recebeu-2',
      cartao,
      '2016-12-31',
      7000,
      'Pagamento recebido',
      {
        categoryId: '05100000',
        operationType: 'PAGAMENTO_FATURA',
      },
    );
    await linkBank(cartao, 34000);
    expect(await run()).toMatchObject({ settled: 1, linked: 0, duplicates: 0 });
    expect((await stored('pagou-2'))?.transfer_id).toBe('recebeu-2');
    expect(await stored(String(expected))).toBeNull();
    expect(await balanceOf(cartao)).toBe(34000);
  });

  it('aposenta o lembrete que ninguém atende, e o traz de volta', async () => {
    await loadMappings();
    await loadRules();
    schedulesApp.startServices();
    const isCompleted = async (id: string) =>
      (
        await db.first<{ completed: 0 | 1 }>(
          'SELECT completed FROM schedules WHERE id = ?',
          [id],
        )
      )?.completed;
    const remind = (date: string) =>
      runHandler(schedulesApp.handlers['schedule/create'], {
        conditions: [
          { op: 'is', field: 'account', value: cartao },
          { op: 'is', field: 'amount', value: -2500 },
          { op: 'is', field: 'date', value: date },
        ],
      });
    const old = await remind('2016-12-10');
    const recent = await remind('2016-12-28');

    expect(await run()).toMatchObject({ reminders: 1 });
    expect(await isCompleted(old)).toBe(1);
    expect(await isCompleted(recent)).toBe(0);

    const [{ at, items }] = (await status()).runs;
    const index = items.findIndex(({ type }) => type === 'retireReminder');
    await runHandler(app.handlers['autopilot-undo'], { at, index });
    expect(await isCompleted(old)).toBe(0);
    expect(await run()).toMatchObject({ reminders: 0 });
    await schedulesApp.stopServices();
  });
});
