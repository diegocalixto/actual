import { generateTransaction } from '@actual-app/core/mocks';

import { groupByDay } from './groupByDay';

function on(date: string, id = date) {
  const [transaction] = generateTransaction({ account: 'account', date });
  return { ...transaction, id };
}

function idsByDay(...transactions: ReturnType<typeof on>[]) {
  return groupByDay(transactions).map(({ id, transactions }) => [
    id,
    transactions.map(({ id }) => id),
  ]);
}

describe('groupByDay', () => {
  it('puts the transactions of a day together', () => {
    expect(
      idsByDay(
        on('2026-05-20', 'a'),
        on('2026-05-20', 'b'),
        on('2026-05-19', 'c'),
      ),
    ).toEqual([
      ['2026-05-20', ['a', 'b']],
      ['2026-05-19', ['c']],
    ]);
  });

  it('keeps what is scheduled apart from what happened', () => {
    expect(
      idsByDay(
        on('2026-05-25', 'preview/rent/2026-05-25'),
        on('2026-05-21', 'preview/gym/2026-05-21'),
        on('2026-05-25', 'a'),
      ),
    ).toEqual([
      ['preview/2026-05-25', ['preview/rent/2026-05-25']],
      ['preview/2026-05-21', ['preview/gym/2026-05-21']],
      ['2026-05-25', ['a']],
    ]);
  });

  it('gives a day that comes back the section it had', () => {
    expect(
      idsByDay(
        on('2026-05-20', 'a'),
        on('2026-05-19', 'b'),
        on('2026-05-20', 'c'),
      ),
    ).toEqual([
      ['2026-05-20', ['a', 'c']],
      ['2026-05-19', ['b']],
    ]);
  });
});
