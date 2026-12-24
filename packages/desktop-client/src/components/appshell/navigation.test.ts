import { placeOfPage } from './navigation';

describe('placeOfPage', () => {
  it('Início has no colour of its own', () => {
    expect(placeOfPage('/')).toBeNull();
    expect(placeOfPage('/home')).toBeNull();
  });

  it('a screen a button opens is that place', () => {
    expect(placeOfPage('/spending')).toBe('spending');
    expect(placeOfPage('/cards')).toBe('cards');
    expect(placeOfPage('/accounts')).toBe('accounts');
    expect(placeOfPage('/subscriptions')).toBe('subscriptions');
    expect(placeOfPage('/accounts/all')).toBe('entries');
    expect(placeOfPage('/reports')).toBe('reports');
    expect(placeOfPage('/more')).toBe('more');
  });

  it('what a screen leads to stays in its colour', () => {
    expect(placeOfPage('/reports/cash-flow')).toBe('reports');
    expect(placeOfPage('/categories/abc')).toBe('spending');
    expect(placeOfPage('/transactions/abc')).toBe('entries');
    expect(placeOfPage('/review')).toBe('entries');
    expect(placeOfPage('/rules/abc')).toBe('more');
    expect(placeOfPage('/settings')).toBe('more');
  });

  it("a card's own page is under Cartões, any other account under Contas", () => {
    expect(placeOfPage('/accounts/card', ['card'])).toBe('cards');
    expect(placeOfPage('/accounts/bank', ['card'])).toBe('accounts');
    expect(placeOfPage('/accounts/offbudget', ['card'])).toBe('accounts');
  });
});
