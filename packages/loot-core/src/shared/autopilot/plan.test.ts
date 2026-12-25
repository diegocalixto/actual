import { describe, expect, it } from 'vitest';

import { planAutopilot } from './plan';
import {
  cardPurchase,
  COMPANY,
  entry,
  FRIEND,
  input,
  moneySent,
  OWNER,
} from './test-helpers';
import type {
  AutopilotAction,
  AutopilotInput,
  AutopilotTransaction,
} from './types';
import { undoKey } from './undo';

const SAME_PERSON = '04000000';
const CARD_PAYMENT = '05100000';
const PIX = '05070000';

function actionsOf<Type extends AutopilotAction['type']>(
  file: AutopilotInput,
  type: Type,
): Array<Extract<AutopilotAction, { type: Type }>> {
  return planAutopilot(file).actions.filter(
    (action): action is Extract<AutopilotAction, { type: Type }> =>
      action.type === type,
  );
}

function categoryOf(
  transactions: AutopilotTransaction[],
  id: string,
  options?: Parameters<typeof input>[1],
) {
  return actionsOf(input(transactions, options), 'categorize').find(
    action => action.id === id,
  );
}

const paidBill = (date: string, amount: number, id?: string) =>
  entry(
    'conta-a',
    date,
    -amount,
    'Fatura Paga Azul',
    moneySent(CARD_PAYMENT, OWNER, COMPANY, 'OUTROS'),
    id ? { id } : {},
  );

const receivedBill = (date: string, amount: number, raw = {}, changes = {}) =>
  entry(
    'cartao-a',
    date,
    amount,
    'Pagamento recebido',
    { categoryId: CARD_PAYMENT, operationType: 'PAGAMENTO_FATURA', ...raw },
    changes,
  );

/** Tells the planner which account is the card. */
const aPurchase = (date = '2026-05-02') =>
  entry(
    'cartao-a',
    date,
    -5000,
    'PADARIA DA ESQUINA',
    cardPurchase('11010000', 5812),
  );

describe('transferências entre contas próprias', () => {
  const sent = entry(
    'conta-a',
    '2026-05-04',
    -150000,
    'MARINA COSTA PRADO',
    moneySent(SAME_PERSON, OWNER, OWNER),
  );
  const received = entry(
    'conta-b',
    '2026-05-04',
    150000,
    'MARINA COSTA PRADO',
    moneySent(SAME_PERSON, OWNER, OWNER),
  );

  it('junta as duas pontas da mesma transferência', () => {
    expect(actionsOf(input([sent, received]), 'link')).toEqual([
      {
        type: 'link',
        outflowId: sent.id,
        inflowId: received.id,
        isCardPayment: false,
        amount: 150000,
      },
    ]);
  });

  it('não confunde uma compra com o Pix de um amigo do mesmo valor', () => {
    const purchase = entry(
      'conta-a',
      '2026-05-04',
      -5000,
      'PADARIA DA ESQUINA',
      { categoryId: '11010000', operationType: 'CARTAO' },
    );
    const fromFriend = entry(
      'conta-b',
      '2026-05-04',
      5000,
      'JOAO PEDRO LIMA',
      moneySent(PIX, FRIEND, OWNER),
    );
    expect(actionsOf(input([purchase, fromFriend]), 'link')).toEqual([]);
  });

  it('não junta o que está longe demais no tempo', () => {
    const late = { ...received, date: '2026-05-14' };
    expect(actionsOf(input([sent, late]), 'link')).toEqual([]);
  });

  it('não refaz a ligação que o usuário desfez', () => {
    const undone = new Set([undoKey.link(sent.id, received.id)]);
    expect(
      actionsOf(input([sent, received], { memory: { undone } }), 'link'),
    ).toEqual([]);
  });

  it('não deixa categoria numa transferência', () => {
    expect(actionsOf(input([sent, received]), 'categorize')).toEqual([]);
  });
});

describe('fatura do cartão', () => {
  it('junta o pagamento que saiu da conta com o que entrou no cartão', () => {
    const paid = paidBill('2026-05-05', 200000);
    const received = receivedBill('2026-05-06', 200000);
    const [link] = actionsOf(input([aPurchase(), paid, received]), 'link');
    expect(link).toMatchObject({
      outflowId: paid.id,
      inflowId: received.id,
      isCardPayment: true,
    });
  });

  it('espera o pagamento no cartão enquanto o banco dele não é lido', () => {
    const paid = paidBill('2026-05-01', 200000);
    const expectedWhen = (knownUntil: string) =>
      actionsOf(
        input([aPurchase(), paid], {
          balances: { 'cartao-a': -5000 },
          knownUntil: { 'cartao-a': knownUntil },
        }),
        'expect',
      );
    expect(expectedWhen('2026-05-20')).toEqual([]);
    expect(expectedWhen('2026-05-10')).toHaveLength(1);
  });

  it('anota no cartão o pagamento que o banco ainda não mostrou', () => {
    const paid = paidBill('2026-05-18', 200000);
    const plan = planAutopilot(
      input([aPurchase(), paid], { balances: { 'cartao-a': -5000 } }),
    );
    expect(plan.actions).toContainEqual({
      type: 'expect',
      outflowId: paid.id,
      inflowId: `previsto-${paid.id}`,
      account: 'cartao-a',
      date: '2026-05-18',
      amount: 200000,
    });
    // The bank has not listed it, so it is no reason to say the card is off.
    expect(plan.checks).toContainEqual({
      account: 'cartao-a',
      known: -5000,
      bank: -5000,
      difference: 0,
      inTransit: 200000,
    });
  });

  it('troca a anotação pelo pagamento quando ele aparece', () => {
    const paid = { ...paidBill('2026-05-08', 200000), transferId: 'previsto' };
    const expected: AutopilotTransaction = {
      ...paid,
      id: 'previsto',
      account: 'cartao-a',
      amount: 200000,
      importedId: null,
      importedPayee: null,
      transferId: paid.id,
      isCleared: false,
      entry: null,
    };
    const listed = receivedBill('2026-05-18', 200000);
    const plan = planAutopilot(input([aPurchase(), paid, expected, listed]));
    expect(plan.actions).toContainEqual({
      type: 'settle',
      expectedId: 'previsto',
      outflowId: paid.id,
      inflowId: listed.id,
    });
    expect(plan.actions.some(action => action.type === 'link')).toBe(false);
  });

  it('não anota de novo um pagamento antigo que nunca apareceu', () => {
    const paid = paidBill('2026-04-10', 200000);
    expect(actionsOf(input([aPurchase(), paid]), 'expect')).toEqual([]);
  });
});

describe('lançamentos repetidos', () => {
  const paid = paidBill('2026-05-05', 200000);
  const received = receivedBill('2026-05-05', 200000);
  const again = entry('cartao-a', '2026-05-06', 200000, 'PAGAMENTO COM SALDO', {
    categoryId: '05000000',
    operationType: 'OUTROS',
    booked: false,
  });

  it('tira o pagamento da fatura que o banco listou duas vezes', () => {
    const file = input([aPurchase(), paid, received, again], {
      balances: { 'cartao-a': 195000 },
    });
    expect(actionsOf(file, 'removeDuplicate')).toEqual([
      {
        type: 'removeDuplicate',
        id: again.id,
        keptId: received.id,
        account: 'cartao-a',
        amount: 200000,
        openingId: null,
      },
    ]);
  });

  it('devolve o valor ao saldo inicial quando ele já contava o repetido', () => {
    const opening = entry(
      'cartao-a',
      '2026-05-01',
      -400000,
      '',
      {},
      { importedId: null, isStartingBalance: true, entry: null },
    );
    const file = input([opening, aPurchase(), paid, received, again], {
      balances: { 'cartao-a': -5000 },
    });
    const plan = planAutopilot(file);
    expect(plan.actions).toContainEqual(
      expect.objectContaining({
        type: 'removeDuplicate',
        id: again.id,
        openingId: opening.id,
      }),
    );
    expect(plan.checks).toContainEqual(
      expect.objectContaining({ account: 'cartao-a', difference: 0 }),
    );
  });

  const pending = entry('cartao-a', '2026-05-10', -2590, 'LOJA DO BAIRRO', {
    ...cardPurchase('08000000'),
    booked: false,
  });
  const settled = entry(
    'cartao-a',
    '2026-05-11',
    -2590,
    'LOJA DO BAIRRO',
    cardPurchase('08000000'),
  );

  it('tira a compra que voltou com outro número, quando o saldo prova', () => {
    const file = input([pending, settled], {
      balances: { 'cartao-a': -2590 },
    });
    expect(actionsOf(file, 'removeDuplicate')).toEqual([
      expect.objectContaining({ id: pending.id, keptId: settled.id }),
    ]);
  });

  it('mantém duas compras iguais quando o saldo do banco conta as duas', () => {
    const file = input([pending, settled], {
      balances: { 'cartao-a': -5180 },
    });
    expect(actionsOf(file, 'removeDuplicate')).toEqual([]);
  });

  it('não tira nada para explicar uma diferença parecida', () => {
    const file = input([pending, settled], {
      balances: { 'cartao-a': -2000 },
    });
    expect(actionsOf(file, 'removeDuplicate')).toEqual([]);
  });

  it('tira a linha pendente que o banco trocou por outra igual', () => {
    const file = input([pending, settled], {
      memory: { undelivered: new Set([pending.id]) },
    });
    expect(actionsOf(file, 'removeDuplicate')).toEqual([
      expect.objectContaining({ id: pending.id, keptId: settled.id }),
    ]);
  });

  it('mantém o que o banco deixou de listar, mas ainda conta no saldo', () => {
    const file = input([pending, settled], {
      balances: { 'cartao-a': -5180 },
      memory: { undelivered: new Set([pending.id]) },
    });
    expect(actionsOf(file, 'removeDuplicate')).toEqual([]);
  });

  it('tira a compra pendente que nunca foi cobrada', () => {
    const file = input([aPurchase(), pending], {
      balances: { 'cartao-a': -5000 },
      memory: { undelivered: new Set([pending.id]) },
    });
    expect(actionsOf(file, 'removeDuplicate')).toEqual([
      expect.objectContaining({ id: pending.id, keptId: null }),
    ]);
  });

  it('tira a marca de dúvida do que o saldo confirma', () => {
    const marked = { ...settled, notes: 'Compra #conferir-duplicata' };
    const file = input([pending, marked], {
      balances: { 'cartao-a': -5180 },
    });
    expect(actionsOf(file, 'clearDoubt')).toEqual([
      { type: 'clearDoubt', id: marked.id, notes: 'Compra' },
    ]);
  });
});

describe('categorias', () => {
  it('segue o que o arquivo sempre fez com o lugar', () => {
    const before = [
      entry(
        'cartao-a',
        '2026-04-02',
        -100,
        'LOJINHA DO ZE',
        {},
        {
          category: 'mercado',
        },
      ),
      entry(
        'cartao-a',
        '2026-04-09',
        -100,
        'LOJINHA DO ZE',
        {},
        {
          category: 'mercado',
        },
      ),
    ];
    const now = entry(
      'cartao-a',
      '2026-05-02',
      -100,
      'LOJINHA DO ZE',
      cardPurchase('11010000', 5812),
    );
    expect(categoryOf([...before, now], now.id)).toMatchObject({
      category: 'mercado',
      reason: 'history',
    });
  });

  it('adota uma correção repetida duas vezes', () => {
    const uses = [
      ['2026-03-01', 'mercado'],
      ['2026-03-08', 'mercado'],
      ['2026-03-15', 'mercado'],
      ['2026-04-01', 'restaurantes'],
      ['2026-04-08', 'restaurantes'],
    ].map(([date, category]) =>
      entry('cartao-a', date, -100, 'LOJINHA DO ZE', {}, { category }),
    );
    const now = entry('cartao-a', '2026-05-02', -100, 'LOJINHA DO ZE');
    expect(categoryOf([...uses, now], now.id)?.category).toBe('restaurantes');
  });

  it('usa o que o banco diz de uma loja que nunca viu', () => {
    const purchase = entry(
      'cartao-a',
      '2026-05-02',
      -8000,
      'TRES IRMAOSSAO PAULOBRA',
      cardPurchase('19050001', 5541),
    );
    expect(categoryOf([purchase], purchase.id)).toMatchObject({
      category: 'combustivel',
      reason: 'bank',
      confidence: 'likely',
    });
  });

  it('trata Pix a uma pessoa como Pix, diga o banco o que disser', () => {
    const pix = entry(
      'conta-a',
      '2026-05-02',
      -2000,
      'JOAO PEDRO LIMA',
      moneySent('10000000', OWNER, FRIEND),
    );
    expect(categoryOf([pix], pix.id)?.category).toBe('pix-enviado');
  });

  it('tira do "Pix enviado" a empresa que se sabe o que vende', () => {
    const pix = entry(
      'conta-a',
      '2026-05-02',
      -30000,
      'IRMAOS COSTA SUPERMERCADO LTDA',
      moneySent('10000000', OWNER, COMPANY),
      { category: 'pix-enviado' },
    );
    expect(categoryOf([pix], pix.id)).toMatchObject({
      category: 'mercado',
      previous: 'pix-enviado',
    });
  });

  it('não mexe em categoria que o usuário pôs', () => {
    const purchase = entry(
      'cartao-a',
      '2026-05-02',
      -8000,
      'POSTO CENTRAL',
      cardPurchase('19050001', 5541),
      { category: 'compras' },
    );
    expect(categoryOf([purchase], purchase.id)).toBeUndefined();
  });

  it('separa o salário do resto que o empregador paga', () => {
    const payroll = (date: string, changes = {}) =>
      entry(
        'conta-a',
        date,
        500000,
        'EMPREGADOR S.A.',
        moneySent('01010000', COMPANY, OWNER, 'FOLHA_PAGAMENTO'),
        changes,
      );
    const refund = entry(
      'conta-a',
      '2026-05-10',
      40000,
      'EMPREGADOR S.A.',
      moneySent('05080000', COMPANY, OWNER, 'TED'),
    );
    const latest = payroll('2026-05-04');
    const file = [
      payroll('2026-03-02', { category: 'salario' }),
      payroll('2026-04-01', { category: 'salario' }),
      latest,
      refund,
    ];
    expect(categoryOf(file, latest.id)?.category).toBe('salario');
    expect(categoryOf(file, refund.id)?.category).toBe('outras-receitas');
  });

  it('devolve o estorno para onde a compra foi', () => {
    const bought = entry(
      'cartao-a',
      '2026-05-02',
      -8000,
      'LOJINHA DO ZE',
      {},
      { category: 'compras' },
    );
    const refund = entry(
      'cartao-a',
      '2026-05-05',
      8000,
      'Estorno de LOJINHA DO ZE',
    );
    expect(categoryOf([bought, refund], refund.id)?.category).toBe('compras');
  });

  it('anula as duas pernas de um Pix pago com o cartão', () => {
    const lent = entry(
      'conta-a',
      '2026-05-02',
      4810,
      'Crédito liberado para Pix Azul 0000',
      { categoryId: PIX, operationType: 'OUTROS' },
    );
    const spent = entry(
      'conta-a',
      '2026-05-02',
      -4810,
      'CANTINA BELA LTDA',
      moneySent('11010000', OWNER, COMPANY, 'OUTROS'),
    );
    const actions = actionsOf(input([lent, spent]), 'categorize');
    expect(actions.map(action => action.category)).toEqual([
      'restaurantes',
      'restaurantes',
    ]);
    expect(actionsOf(input([lent, spent]), 'link')).toEqual([]);
  });

  it('obedece a resposta do usuário acima de tudo', () => {
    const purchase = entry(
      'cartao-a',
      '2026-05-02',
      -8000,
      'POSTO CENTRAL',
      cardPurchase('19050001', 5541),
    );
    expect(
      categoryOf([purchase], purchase.id, {
        memory: { answers: { POSTOCENTRAL: 'compras' } },
      }),
    ).toMatchObject({ category: 'compras', reason: 'answer' });
  });
});

describe('o que sobra para o usuário', () => {
  const unknown = (id: string, changes = {}) =>
    entry(
      'cartao-a',
      '2026-05-02',
      -8000,
      'QUATRO FOLHAS',
      cardPurchase('08000000'),
      { id, ...changes },
    );

  it('aplica um palpite e pede uma olhada, uma vez por lugar', () => {
    const plan = planAutopilot(input([unknown('a'), unknown('b')]));
    expect(
      plan.actions.filter(action => action.type === 'categorize'),
    ).toHaveLength(2);
    expect(plan.questions).toEqual([
      expect.objectContaining({
        key: 'QUATROFOLHAS',
        name: 'Quatro Folhas',
        count: 2,
        total: -16000,
        suggestion: 'compras',
        isApplied: true,
      }),
    ]);
  });

  it('continua sendo palpite na compra seguinte, até a resposta', () => {
    const file = [unknown('a', { category: 'compras' }), unknown('b')];
    const guesses = { QUATROFOLHAS: 'compras' };
    expect(
      planAutopilot(input(file, { memory: { guesses } })).questions,
    ).toHaveLength(1);
    expect(
      planAutopilot(
        input(file, {
          memory: { guesses, answers: { QUATROFOLHAS: 'compras' } },
        }),
      ).questions,
    ).toHaveLength(0);
  });

  it('pergunta quando não há nem palpite, por menor que seja', () => {
    const purchase = entry('cartao-a', '2025-05-02', -800, 'XYZ QUALQUER');
    expect(planAutopilot(input([purchase])).questions).toEqual([
      expect.objectContaining({
        account: 'cartao-a',
        isApplied: false,
        suggestion: null,
      }),
    ]);
  });

  it('fica com o palpite sem perguntar quando não vale a atenção', () => {
    const questionsFor = (...purchases: AutopilotTransaction[]) => {
      const plan = planAutopilot(input(purchases));
      expect(
        plan.actions.filter(action => action.type === 'categorize'),
      ).toHaveLength(purchases.length);
      return plan.questions;
    };
    // Uma compra só e pequena, uma antiga, e uma que o banco não nomeou.
    expect(questionsFor(unknown('a', { amount: -1800 }))).toEqual([]);
    expect(questionsFor(unknown('a', { date: '2025-12-02' }))).toEqual([]);
    expect(
      questionsFor(
        entry(
          'cartao-a',
          '2026-05-02',
          -8000,
          'NULL',
          cardPurchase('08000000'),
        ),
      ),
    ).toEqual([]);
    // Pequena, mas de um lugar aonde se volta.
    expect(
      questionsFor(
        unknown('a', { amount: -1800 }),
        unknown('b', { amount: -1900 }),
      ),
    ).toHaveLength(1);
  });

  it('pergunta uma a uma as compras que o banco não nomeou', () => {
    const nameless = (id: string, amount: number) =>
      entry('cartao-a', '2026-05-02', amount, 'NULL', {}, { id });
    const { questions } = planAutopilot(
      input([nameless('a', -3500), nameless('b', -1200)]),
    );
    expect(questions).toEqual([
      expect.objectContaining({ key: 'a', name: null, total: -3500 }),
      expect.objectContaining({ key: 'b', name: null, total: -1200 }),
    ]);
  });

  it('diz de que conta saiu, quando foi de uma só', () => {
    const [here] = planAutopilot(input([unknown('a'), unknown('b')])).questions;
    expect(here.account).toBe('cartao-a');
    const [both] = planAutopilot(
      input([unknown('a'), unknown('b', { account: 'conta-a' })]),
    ).questions;
    expect(both.account).toBeNull();
  });
});

describe('conferência com o banco', () => {
  const opening = entry(
    'conta-a',
    '2026-05-01',
    -1510,
    '',
    {},
    { id: 'abertura', importedId: null, isStartingBalance: true, entry: null },
  );
  const deposit = entry('conta-a', '2026-05-02', 10000, 'DEPOSITO');

  it('acerta o saldo inicial de uma diferença que não se mexe', () => {
    const file = input([opening, deposit], {
      balances: { 'conta-a': 10000 },
      memory: {
        differences: { 'conta-a': { amount: -1510, since: '2026-05-10' } },
      },
    });
    const plan = planAutopilot(file);
    expect(plan.actions).toContainEqual({
      type: 'adjustOpening',
      account: 'conta-a',
      openingId: 'abertura',
      amount: 1510,
    });
    expect(plan.checks).toContainEqual(
      expect.objectContaining({ account: 'conta-a', difference: 0 }),
    );
  });

  it('espera quando a diferença acabou de aparecer', () => {
    const file = input([opening, deposit], {
      balances: { 'conta-a': 10000 },
      memory: {
        differences: { 'conta-a': { amount: -1510, since: '2026-05-19' } },
      },
    });
    expect(actionsOf(file, 'adjustOpening')).toEqual([]);
  });

  it('dá a um cartão a fatura inteira para listar o que já conta', () => {
    const cardOpening = { ...opening, account: 'cartao-a' };
    const off = (since: string) =>
      actionsOf(
        input([cardOpening, aPurchase()], {
          balances: { 'cartao-a': -10030 },
          memory: { differences: { 'cartao-a': { amount: 3520, since } } },
        }),
        'adjustOpening',
      );
    expect(off('2026-04-20')).toEqual([]);
    expect(off('2026-04-01')).toEqual([
      expect.objectContaining({ account: 'cartao-a', amount: -3520 }),
    ]);
  });

  it('não conta os dias em que o banco não foi lido', () => {
    const file = input([opening, deposit], {
      balances: { 'conta-a': 10000 },
      knownUntil: { 'conta-a': '2026-05-12' },
      memory: {
        differences: { 'conta-a': { amount: -1510, since: '2026-05-10' } },
      },
    });
    expect(actionsOf(file, 'adjustOpening')).toEqual([]);
  });

  it('nunca dá baixa sozinho numa diferença grande', () => {
    const file = input([opening, deposit], {
      balances: { 'conta-a': 90000 },
      memory: {
        differences: { 'conta-a': { amount: -81510, since: '2026-05-01' } },
      },
    });
    expect(actionsOf(file, 'adjustOpening')).toEqual([]);
  });
});

describe('lembretes de cobranças que pararam', () => {
  const reminder = {
    id: 'lembrete',
    name: 'Clube',
    account: 'cartao-a',
    nextDate: '2026-05-02',
    lastAnswered: null,
  };
  const retired = (
    changes: Partial<AutopilotInput['reminders'][number]>,
    options: Parameters<typeof input>[1] = {},
  ) =>
    actionsOf(
      input([aPurchase()], {
        balances: { 'cartao-a': -5000 },
        reminders: [{ ...reminder, ...changes }],
        ...options,
      }),
      'retireReminder',
    );

  it('não aposenta nada por falta de leitura do banco', () => {
    expect(retired({}, { knownUntil: { 'cartao-a': '2026-05-04' } })).toEqual(
      [],
    );
  });

  it('aposenta o que o banco já devia ter mostrado', () => {
    expect(retired({})).toEqual([
      {
        type: 'retireReminder',
        id: 'lembrete',
        name: 'Clube',
        date: '2026-05-02',
      },
    ]);
  });

  it('espera o que está só atrasado', () => {
    expect(retired({ nextDate: '2026-05-12' })).toEqual([]);
  });

  it('não mexe no que ainda vai vencer', () => {
    expect(retired({ nextDate: '2026-06-28' })).toEqual([]);
  });

  it('não aposenta o que foi atendido e só não andou para o mês seguinte', () => {
    expect(retired({ lastAnswered: '2026-04-30' })).toEqual([]);
    expect(
      retired({ nextDate: '2026-04-02', lastAnswered: '2026-05-02' }),
    ).toEqual([]);
    expect(retired({ lastAnswered: '2026-04-02' })).toHaveLength(1);
  });

  it('não mexe no de uma conta que nenhum banco confere', () => {
    expect(retired({}, { balances: {} })).toEqual([]);
  });

  it('não aposenta de novo o que a pessoa trouxe de volta', () => {
    expect(
      retired({}, { memory: { undone: new Set(['reminder:lembrete']) } }),
    ).toEqual([]);
  });
});
