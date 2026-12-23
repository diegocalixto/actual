import { generateTransaction } from '@actual-app/core/mocks';

import { flattenPages } from './useTransactions';

function page(...ids: string[]) {
  return ids.map(id => ({
    ...generateTransaction({ account: 'account' })[0],
    id,
  }));
}

function idsOf(...pages: ReturnType<typeof page>[]) {
  return flattenPages({ pages, pageParams: pages.map((_, i) => i) }).map(
    ({ id }) => id,
  );
}

describe('flattenPages', () => {
  it('joins the pages in order', () => {
    expect(idsOf(page('a', 'b'), page('c'))).toEqual(['a', 'b', 'c']);
    expect(flattenPages(undefined)).toEqual([]);
  });

  it('lists once what a new entry pushed into the next page', () => {
    expect(idsOf(page('a', 'b', 'c'), page('c', 'd'))).toEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
    // Read before and after two entries that landed further down.
    expect(idsOf(page('a', 'b', 'c'), page('b', 'c', 'd'))).toEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
  });
});
