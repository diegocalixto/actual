import type { RuleEntity } from '@actual-app/core/types/models';

import { isScheduleRule, readRule } from './readRule';

const names = {
  payees: [{ id: 'p1', name: 'Spotify' }],
  categories: [{ id: 'c1', name: 'Assinaturas' }],
  accounts: [{ id: 'a1', name: 'Cartão azul' }],
  schedules: [{ id: 's1', name: 'Aluguel' }],
};

const rule = (
  conditions: unknown[],
  actions: unknown[],
  conditionsOp: 'and' | 'or' = 'and',
) =>
  ({
    id: 'r',
    stage: null,
    conditionsOp,
    conditions,
    actions,
  }) as RuleEntity;

const toCategory = { op: 'set', field: 'category', value: 'c1', type: 'id' };

describe('readRule', () => {
  it('says what it looks for and what becomes of it', () => {
    const reading = readRule(
      rule(
        [{ field: 'imported_payee', op: 'contains', value: 'SPOTIFY' }],
        [{ op: 'set', field: 'payee', value: 'p1', type: 'id' }, toCategory],
      ),
      names,
    );
    expect(reading).toMatchObject({
      when: 'SPOTIFY',
      then: 'Spotify · Assinaturas',
      look: { glyph: 'music' },
    });
  });

  it('starts with the words, then where and how much', () => {
    const { when } = readRule(
      rule(
        [
          { field: 'account', op: 'is', value: 'a1' },
          { field: 'amount', op: 'gt', value: 5000 },
          { field: 'imported_payee', op: 'contains', value: 'IFD*' },
          { field: 'imported_payee', op: 'doesNotContain', value: 'CLUB' },
          { field: 'notes', op: 'contains', value: 'pix' },
        ],
        [toCategory],
      ),
      names,
    );
    expect(when).toMatch(
      /^IFD\* · menos CLUB · nota com pix · Cartão azul · acima de .*50,00$/,
    );
  });

  it('reads a pattern of plain words as a list, and any other as it is', () => {
    const when = (value: string) =>
      readRule(
        rule([{ field: 'imported_payee', op: 'matches', value }], [toCategory]),
        names,
      ).when;
    expect(when('IFOOD|IFD')).toBe('IFOOD ou IFD');
    expect(when('^IFD.*$')).toBe('^IFD.*$');
  });

  it('joins either-or conditions as such', () => {
    const { when } = readRule(
      rule(
        [
          { field: 'payee', op: 'is', value: 'p1' },
          { field: 'account', op: 'oneOf', value: ['a1', 'gone'] },
        ],
        [toCategory],
        'or',
      ),
      names,
    );
    expect(when).toBe('Spotify ou Cartão azul, (deleted)');
  });

  it('counts the parts of a split', () => {
    const { then, look } = readRule(
      rule(
        [{ field: 'payee', op: 'is', value: 'p1' }],
        [
          { op: 'set-split-amount', value: 0, options: { splitIndex: 1 } },
          { ...toCategory, options: { splitIndex: 1 } },
          { op: 'set-split-amount', value: 0, options: { splitIndex: 2 } },
        ],
      ),
      names,
    );
    expect(then).toBe('dividir em 2 · Assinaturas');
    expect(look.glyph).toBe('split');
  });

  it('knows a rule that belongs to a schedule', () => {
    const link = rule([], [{ op: 'link-schedule', value: 's1' }]);
    expect(isScheduleRule(link)).toBe(true);
    expect(readRule(link, names)).toMatchObject({
      when: 'Sempre',
      then: 'Aluguel',
    });
    expect(isScheduleRule(rule([], [toCategory]))).toBe(false);
  });
});
