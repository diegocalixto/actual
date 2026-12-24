import { chargeKey } from '@actual-app/core/shared/autopilot/journal';
import type { AutopilotQuestion } from '@actual-app/core/shared/autopilot/types';
import { indicatorCategories } from '@actual-app/core/shared/month-indicators';
import { describe, expect, it } from 'vitest';

import { firstBusinessDay, isBusinessDay } from './businessDays';
import { readCardBill } from './cardBill';
import { readInstallment, withoutPixOnCredit } from './entries';
import type { Entry } from './entries';
import { monthFlow } from './monthFlow';
import { recentNotices } from './notices';
import { nextPayday, sameDayNextMonth } from './payday';
import { sortQuestions } from './questions';
import { findCommitments, upcomingCharges } from './recurring';
import {
  firstWholeMonth,
  monthsAvailable,
  spendingOfMonth,
  usualSpending,
} from './spending';

const categories = indicatorCategories(
  [
    { id: 'salario', name: 'Salário', is_income: true, group: 'r' },
    { id: 'mercado', name: 'Supermercado', is_income: false, group: 'g' },
    { id: 'viagens', name: 'Viagens', is_income: false, group: 'g' },
    { id: 'assinaturas', name: 'Assinaturas', is_income: false, group: 'g' },
    { id: 'seguros', name: 'Seguros', is_income: false, group: 'g' },
  ],
  [
    { id: 'r', name: 'Receitas', is_income: true },
    { id: 'g', name: 'Gastos', is_income: false },
  ],
  () => null,
);
const nameOf = categories.nameOf;

let next = 0;
function entry(
  date: string,
  amount: number,
  category: string | null,
  payee: string,
  changes: Partial<Entry> = {},
): Entry {
  next += 1;
  return {
    id: `e${next}`,
    date,
    amount,
    account: 'conta',
    category,
    payee,
    payeeName: payee,
    notes: null,
    ...changes,
  };
}

describe('gastos do mês', () => {
  const month = [
    entry('2026-05-02', -30000, 'mercado', 'Mercado'),
    entry('2026-05-09', -10000, 'mercado', 'Feira'),
    entry('2026-05-10', 5000, 'mercado', 'Mercado'),
    entry('2026-05-11', -2000, null, 'Desconhecido'),
    entry('2026-05-12', 7000, 'viagens', 'Companhia aérea'),
    entry('2026-05-04', 500000, 'salario', 'Empresa'),
    entry('2026-04-30', -99900, 'mercado', 'Mercado'),
  ];

  it('soma por categoria e por lugar, com estorno abatido', () => {
    const spending = spendingOfMonth(month, '2026-05', categories);
    expect(
      spending.categories.map(({ name, amount }) => [name, amount]),
    ).toEqual([
      ['Supermercado', 35000],
      [null, 2000],
    ]);
    expect(
      spending.categories[0].places.map(({ name, amount }) => [name, amount]),
    ).toEqual([
      ['Mercado', 25000],
      ['Feira', 10000],
    ]);
    expect(spending.credits.map(({ name }) => name)).toEqual(['Viagens']);
  });

  it('fecha com o total que os relatórios mostram', () => {
    const {
      totals,
      categories: list,
      credits,
    } = spendingOfMonth(month, '2026-05', categories);
    expect(totals.spending).toBe(30000);
    expect(
      [...list, ...credits].reduce((sum, { amount }) => sum + amount, 0),
    ).toBe(totals.spending);
    expect(totals.classifiedIncome).toBe(500000);
  });
});

describe('o mês dia a dia', () => {
  const lines = [
    entry('2026-05-02', -30000, 'mercado', 'Mercado'),
    entry('2026-05-04', 500000, 'salario', 'Empresa'),
    entry('2026-05-04', 5000, 'mercado', 'Mercado'),
    entry('2026-05-06', -7000, 'viagens', 'Companhia aérea'),
    entry('2026-04-30', -99900, 'mercado', 'Mercado'),
  ];

  it('soma até cada dia, e o último é o mês inteiro', () => {
    const flow = monthFlow(lines, '2026-05', '2026-05-05', categories);
    expect(flow.map(({ day }) => day)).toEqual([
      '2026-05-01',
      '2026-05-02',
      '2026-05-03',
      '2026-05-04',
      '2026-05-05',
    ]);
    expect(flow[0]).toMatchObject({ income: 0, spending: 0, result: 0 });
    expect(flow[2]).toMatchObject({ spending: 30000, result: -30000 });
    expect(flow[4]).toMatchObject({
      income: 500000,
      spending: 25000,
      result: 475000,
    });
  });

  it('um mês que acabou vai até o fim e fecha com o total', () => {
    const flow = monthFlow(lines, '2026-05', '2026-07-10', categories);
    const { totals } = spendingOfMonth(lines, '2026-05', categories);
    expect(flow).toHaveLength(31);
    expect(flow.at(-1)).toMatchObject({
      spending: totals.spending,
      result: totals.classifiedResult,
    });
  });
});

describe('perguntas', () => {
  it('só o que não foi arquivado espera por uma resposta', () => {
    const question = (id: string, isApplied: boolean) =>
      ({ id, isApplied }) as unknown as AutopilotQuestion;
    const { open, guessed } = sortQuestions([
      question('a', true),
      question('b', false),
      question('c', true),
    ]);
    expect(open).toEqual([question('b', false)]);
    expect(guessed).toEqual([question('a', true), question('c', true)]);
    expect(sortQuestions(undefined)).toEqual({ open: [], guessed: [] });
  });
});

describe('Pix no crédito', () => {
  const lent = (date: string, amount: number, changes: Partial<Entry> = {}) =>
    entry(date, amount, 'mercado', 'Pix no crédito', {
      notes: 'Crédito liberado para Pix Cartão 1234',
      ...changes,
    });
  const onCard = entry('2026-05-16', -5060, 'mercado', 'Lanchonete', {
    account: 'cartao',
  });

  it('conta a compra uma vez, no cartão', () => {
    const lines = [
      onCard,
      entry('2026-05-16', -4810, 'mercado', 'Lanchonete'),
      lent('2026-05-16', 4810),
    ];
    expect(withoutPixOnCredit(lines)).toEqual([onCard]);
  });

  it('não some com o que não veio do cartão, nem com o Pix que sobra', () => {
    const lines = [
      entry('2026-05-16', -4810, 'mercado', 'Lanchonete'),
      entry('2026-05-16', -4810, 'mercado', 'Lanchonete'),
      lent('2026-05-16', 4810),
      lent('2026-05-16', 9900),
      entry('2026-05-16', 3000, 'mercado', 'Mercado', { notes: 'Estorno' }),
      entry('2026-05-16', -3000, 'mercado', 'Mercado'),
    ];
    expect(withoutPixOnCredit(lines).map(({ amount }) => amount)).toEqual([
      -4810, 9900, 3000, -3000,
    ]);
  });
});

describe('o normal', () => {
  const history = ['2026-02', '2026-03', '2026-04'].flatMap(month => [
    entry(`${month}-01`, -10000, 'mercado', 'Mercado'),
    entry(`${month}-20`, -20000, 'mercado', 'Mercado'),
  ]);

  it('compara com os meses anteriores até o mesmo dia', () => {
    const usual = usualSpending(history, '2026-05', '2026-05-10', categories);
    expect(usual).toMatchObject({
      total: 10000,
      months: ['2026-04', '2026-03', '2026-02'],
    });
    expect(usual?.byCategory.get('mercado')).toBe(10000);
  });

  it('compara um mês passado com os meses inteiros', () => {
    expect(
      usualSpending(history, '2026-04', '2026-05-10', categories)?.total,
    ).toBe(30000);
  });

  it('não compara um mês de que os bancos ainda não falaram', () => {
    expect(
      usualSpending(history, '2026-05', '2026-04-28', categories),
    ).toBeNull();
  });

  it('não tem com o que comparar no primeiro mês', () => {
    expect(
      usualSpending(history, '2026-02', '2026-05-10', categories),
    ).toBeNull();
  });

  it('começa a contar quando a última das primeiras contas começa', () => {
    expect(
      firstWholeMonth([
        entry('2026-02-02', -1, 'mercado', 'a', { account: 'cartao' }),
        entry('2026-02-15', -1, 'mercado', 'a', { account: 'conta' }),
        entry('2026-09-15', -1, 'mercado', 'a', { account: 'nova' }),
      ]),
    ).toBe('2026-03');
  });

  it('lista só os meses que o arquivo tem', () => {
    expect(monthsAvailable(history, '2026-05-10', 6)).toEqual([
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
    ]);
  });
});

describe('o que se repete', () => {
  const monthly = (
    payee: string,
    amounts: Array<[string, number]>,
    changes: Partial<Entry> = {},
    category = 'assinaturas',
  ) =>
    amounts.map(([date, amount]) =>
      entry(date, -amount, category, payee, changes),
    );
  const find = (entries: Entry[], today = '2026-05-20') =>
    findCommitments(entries, nameOf, today);

  it('reconhece a cobrança e diz a próxima', () => {
    const { charges, monthlyTotal } = find(
      monthly('Música', [
        ['2026-03-06', 2000],
        ['2026-04-06', 2000],
        ['2026-05-06', 2000],
      ]),
    );
    expect(charges).toEqual([
      expect.objectContaining({
        name: 'Música',
        amount: 2000,
        previousAmount: null,
        nextDate: '2026-06-06',
        status: 'active',
      }),
    ]);
    expect(monthlyTotal).toBe(2000);
  });

  it('segue o preço novo e avisa que mudou', () => {
    const { charges } = find(
      monthly('IA', [
        ['2026-03-20', 57000],
        ['2026-04-20', 57200],
        ['2026-05-20', 111000],
      ]),
    );
    expect(charges).toHaveLength(1);
    expect(charges[0]).toMatchObject({ amount: 111000, previousAmount: 57200 });
  });

  it('separa duas assinaturas da mesma loja', () => {
    const { charges } = find([
      ...monthly('Loja de apps', [
        ['2026-04-07', 2010],
        ['2026-05-07', 2010],
      ]),
      ...monthly('Loja de apps', [
        ['2026-04-13', 10010],
        ['2026-05-13', 10010],
      ]),
    ]);
    expect(charges.map(({ amount }) => amount).sort((a, b) => a - b)).toEqual([
      2010, 10010,
    ]);
  });

  it('chama a cobrança pelo nome que a pessoa deu, mesmo com preço novo', () => {
    const entries = [
      ...monthly('Loja de apps', [
        ['2026-04-07', 2010],
        ['2026-05-07', 2010],
      ]),
      ...monthly('Loja de apps', [
        ['2026-03-13', 9900],
        ['2026-04-13', 9900],
        ['2026-05-13', 10900],
      ]),
    ];
    const payee = entries[0].payee ?? '';
    const { charges } = findCommitments(entries, nameOf, '2026-05-20', {
      [chargeKey(payee, 9900)]: 'Vídeos',
    });
    expect(
      charges.map(({ name, billedBy, amount }) => [name, billedBy, amount]),
    ).toEqual([
      ['Loja de apps', null, 2010],
      ['Vídeos', 'Loja de apps', 10900],
    ]);
  });

  it('percebe a que parou de vir e a tira do total', () => {
    const { charges, monthlyTotal } = find(
      monthly('Clube', [
        ['2026-02-02', 1310],
        ['2026-03-02', 1310],
        ['2026-04-02', 1310],
      ]),
    );
    expect(charges[0].status).toBe('stopped');
    expect(monthlyTotal).toBe(0);
  });

  it('dá uns dias para a que ainda não apareceu', () => {
    const { charges } = find(
      monthly(
        'Seguro',
        [
          ['2026-03-16', 50000],
          ['2026-04-16', 50000],
        ],
        {},
        'seguros',
      ),
    );
    expect(charges[0]).toMatchObject({
      status: 'due',
      nextDate: '2026-05-16',
    });
  });

  it('não chama de atrasado o que o banco ainda não foi ler', () => {
    const entries = [
      entry('2026-04-10', -5000, 'assinaturas', 'Música'),
      entry('2026-05-10', -5000, 'assinaturas', 'Música'),
    ];
    // A cobrança era do dia 10; o banco foi lido pela última vez no dia 8.
    const [unread] = findCommitments(
      entries,
      nameOf,
      '2026-06-28',
      {},
      () => '2026-06-08',
    ).charges;
    expect(unread).toMatchObject({ status: 'active', isLate: false });
    const [read] = findCommitments(entries, nameOf, '2026-06-28').charges;
    expect(read).toMatchObject({ status: 'stopped', isLate: true });
  });

  it('nota a mesma assinatura em dois cartões', () => {
    const { charges } = find([
      ...monthly('Milhas', [
        ['2026-04-15', 4310],
        ['2026-05-15', 4310],
      ]),
      ...monthly('Milhas', [['2026-05-15', 4310]], { account: 'outro' }),
    ]);
    expect(charges).toHaveLength(2);
    expect(charges.every(({ isDoubled }) => isDoubled)).toBe(true);
  });

  it('não chama de assinatura o mercado de todo mês', () => {
    const { charges } = find(
      monthly(
        'Mercado',
        [
          ['2026-03-06', 2000],
          ['2026-04-06', 2000],
          ['2026-05-06', 2000],
        ],
        {},
        'mercado',
      ),
    );
    expect(charges).toEqual([]);
  });

  it('acompanha um parcelamento até a última parcela', () => {
    const part = (date: string, amount: number, notes: string) =>
      entry(date, -amount, 'viagens', 'Companhia aérea', { notes });
    const open = find([part('2026-05-10', 52011, 'Voo 1/2')]);
    expect(open.installments).toEqual([
      expect.objectContaining({
        paid: 1,
        total: 2,
        remaining: 52011,
        nextDate: '2026-06-10',
      }),
    ]);
    expect(
      find([
        part('2026-04-10', 52011, 'Voo 1/2'),
        part('2026-05-10', 52010, 'Voo 2/2'),
      ]).installments,
    ).toEqual([]);
  });

  it('põe na ordem o que vem a seguir', () => {
    const commitments = find([
      ...monthly('Música', [
        ['2026-04-25', 2000],
        ['2026-03-25', 2000],
      ]),
      ...monthly(
        'Seguro',
        [
          ['2026-03-16', 50000],
          ['2026-04-16', 50000],
        ],
        {},
        'seguros',
      ),
    ]);
    expect(
      upcomingCharges(commitments, '2026-05-20', 10).map(
        ({ name, date, isLate }) => [name, date, isLate],
      ),
    ).toEqual([
      ['Seguro', '2026-05-16', true],
      ['Música', '2026-05-25', false],
    ]);
  });
});

describe('novidades', () => {
  const told = (entries: Entry[], today: string) =>
    recentNotices(
      findCommitments(entries, nameOf, today).charges,
      entries,
      today,
    ).map(({ kind, name, amount }) => [kind, name, amount]);

  it('avisa uma vez só da assinatura cobrada em dois cartões', () => {
    const club = [
      entry('2026-05-15', -4310, 'assinaturas', 'Clube'),
      entry('2026-06-15', -4310, 'assinaturas', 'Clube'),
      entry('2026-06-14', -4310, 'assinaturas', 'Clube', { account: 'cartao' }),
    ];
    expect(told(club, '2026-06-20')).toEqual([['doubled', 'Clube', 4310]]);
    expect(told(club, '2026-06-26')).toEqual([]);
  });

  it('avisa da que subiu de preço, e não da que baixou', () => {
    const music = (last: number) => [
      entry('2026-04-08', -2000, 'assinaturas', 'Música'),
      entry('2026-05-08', -2000, 'assinaturas', 'Música'),
      entry('2026-06-08', last, 'assinaturas', 'Música'),
    ];
    expect(told(music(-2900), '2026-06-10')).toEqual([
      ['raised', 'Música', 2900],
    ]);
    expect(told(music(-1700), '2026-06-10')).toEqual([]);
  });

  it('avisa da que começou e dos juros por atraso, já com o estorno', () => {
    const entries = [
      entry('2026-06-09', -3000, 'assinaturas', 'Filmes'),
      entry('2026-06-05', -5700, null, 'Juros e multa'),
      entry('2026-06-05', -4700, null, 'Juros e multa'),
      entry('2026-06-06', 700, null, 'Juros e multa'),
      entry('2026-05-05', -9900, null, 'Juros e multa'),
    ];
    expect(told(entries, '2026-06-10')).toEqual([
      ['lateFees', null, 9700],
      ['started', 'Filmes', 3000],
    ]);
    expect(
      told([entry('2026-06-05', -90, null, 'Juros e multa')], '2026-06-10'),
    ).toEqual([]);
  });
});

describe('dia do salário', () => {
  const salary = (date: string, amount = 500000) =>
    entry(date, amount, 'salario', 'Empresa');
  const isSalary = new Set(['salario']);

  it('segue o primeiro dia útil, com feriado e fim de semana', () => {
    // Nov 1st is a Sunday and the 2nd a holiday; Jan 1st is a holiday on a Friday.
    expect(firstBusinessDay('2026-11')).toBe('2026-11-03');
    expect(firstBusinessDay('2027-01')).toBe('2027-01-04');
    const payday = nextPayday(
      [
        salary('2026-10-01'),
        salary('2026-11-03'),
        salary('2026-12-01', 900000),
      ],
      isSalary,
      '2026-12-23',
    );
    expect(payday).toEqual({
      date: '2027-01-04',
      amount: 500000,
      daysLeft: 12,
      isLate: false,
    });
  });

  it('espera uns dias pelo que já caiu e o banco não listou', () => {
    const before = [salary('2026-10-01'), salary('2026-11-03')];
    const on = (today: string, entries = before) => {
      const payday = nextPayday(entries, isSalary, today);
      return [payday?.date, payday?.isLate];
    };
    expect(on('2026-12-01')).toEqual(['2026-12-01', false]);
    expect(on('2026-12-03')).toEqual(['2026-12-01', true]);
    expect(on('2026-12-03', [...before, salary('2026-12-01')])).toEqual([
      '2027-01-04',
      false,
    ]);
    // Depois disso já não é atraso de extrato.
    expect(on('2026-12-08')).toEqual(['2027-01-04', false]);
  });

  it('não conta os dias para um salário que os bancos não puderam mostrar', () => {
    const paid = [
      salary('2026-10-01'),
      salary('2026-11-03'),
      salary('2026-12-01'),
    ];
    const on = (today: string, known: string) => {
      const payday = nextPayday(paid, isSalary, today, known);
      return payday && [payday.date, payday.isLate];
    };
    // Lidos em 23/12: até o dia do salário a conta vale; dali em diante, não.
    expect(on('2027-01-03', '2026-12-23')).toEqual(['2027-01-04', false]);
    expect(on('2027-01-04', '2026-12-23')).toBeNull();
    expect(on('2027-01-12', '2026-12-23')).toBeNull();
    // Lidos de novo, e ele não veio.
    expect(on('2027-01-06', '2027-01-06')).toEqual(['2027-01-04', true]);
  });

  it('repete o dia quando não é o primeiro útil', () => {
    expect(
      nextPayday(
        [salary('2026-03-15'), salary('2026-04-15'), salary('2026-05-15')],
        isSalary,
        '2026-05-20',
      )?.date,
    ).toBe('2026-06-15');
  });

  it('não promete salário a partir de um só', () => {
    expect(
      nextPayday([salary('2026-05-15')], isSalary, '2026-05-20'),
    ).toBeNull();
  });

  it('conhece os feriados que andam com a Páscoa', () => {
    expect(isBusinessDay('2026-02-16')).toBe(false);
    expect(isBusinessDay('2026-02-17')).toBe(false);
    expect(isBusinessDay('2026-04-03')).toBe(false);
    expect(isBusinessDay('2026-06-04')).toBe(false);
    expect(isBusinessDay('2026-06-05')).toBe(true);
  });

  it('não passa do fim do mês', () => {
    expect(sameDayNextMonth('2026-01-31')).toBe('2026-02-28');
  });
});

describe('parcela na descrição', () => {
  it.each([
    ['CENTAURO CE12     02/02', { number: 2, total: 2 }],
    ['Parcela 9/12 · final 0000', { number: 9, total: 12 }],
    ['AZUL LINHAS ABC12D01/02', { number: 1, total: 2 }],
    ['PADARIA', null],
    ['LOJA 24/7', null],
    [null, null],
  ])('%s', (notes, expected) => {
    expect(readInstallment(notes)).toEqual(expected);
  });
});

describe('fatura do cartão', () => {
  const details = {
    closeDate: '2026-05-25',
    dueDate: '2026-06-02',
    limit: 500000,
    available: null,
    minimumPayment: null,
    bills: [
      { id: 'b2', dueDate: '2026-06-02', total: 200000, minimumPayment: null },
      { id: 'b1', dueDate: '2026-05-02', total: 150000, minimumPayment: null },
    ],
  };

  it('abate da fatura o que já foi pago dela', () => {
    expect(
      readCardBill(
        details,
        -100000,
        [
          { date: '2026-05-02', amount: 150000 },
          { date: '2026-05-20', amount: 120000 },
        ],
        '2026-05-28',
      ),
    ).toMatchObject({
      owed: 100000,
      unpaid: 80000,
      dueDate: '2026-06-02',
      daysLeft: 5,
      isOverdue: false,
      limitUsed: 0.2,
    });
  });

  it('cobra a que passou do dia e não a que foi paga', () => {
    const late = readCardBill(details, -200000, [], '2026-06-05');
    expect(late).toMatchObject({ isOverdue: true, unpaid: 200000 });
    const settled = readCardBill(
      details,
      0,
      [{ date: '2026-06-02', amount: 200000 }],
      '2026-06-05',
    );
    expect(settled).toMatchObject({
      isOverdue: false,
      unpaid: 0,
      dueDate: '2026-07-02',
      isDueDateEstimated: true,
    });
  });

  it('diz só o que sabe quando o banco não informa nada', () => {
    expect(readCardBill(null, -5000, [], '2026-05-20')).toEqual({
      owed: 5000,
      dueDate: null,
      isDueDateEstimated: false,
      daysLeft: null,
      unpaid: 0,
      isOverdue: false,
      limit: null,
      limitUsed: null,
    });
  });
});
