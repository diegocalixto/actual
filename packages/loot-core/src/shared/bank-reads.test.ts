import { describe, expect, it } from 'vitest';

import { lastKnownDay, parseSyncTimestamp } from './bank-reads';

const at = (day: string) => String(new Date(`${day}T12:00:00`).getTime());

describe('última leitura do banco', () => {
  it('responde por hoje quando leu hoje ou ontem', () => {
    expect(lastKnownDay(at('2026-05-20'), '2026-05-20')).toBe('2026-05-20');
    expect(lastKnownDay(at('2026-05-19'), '2026-05-20')).toBe('2026-05-20');
  });

  it('para no dia da leitura quando ela ficou para trás', () => {
    expect(lastKnownDay(at('2026-05-10'), '2026-05-20')).toBe('2026-05-10');
  });

  it('responde por hoje quando não há banco, ou não se sabe', () => {
    expect(lastKnownDay(null, '2026-05-20')).toBe('2026-05-20');
    expect(lastKnownDay('ontem', '2026-05-20')).toBe('2026-05-20');
  });
});

describe('parseSyncTimestamp', () => {
  const instant = 1_761_480_000_000;

  it('lê o instante guardado, em texto ou em número', () => {
    expect(parseSyncTimestamp(String(instant))).toBe(instant);
    expect(parseSyncTimestamp(instant)).toBe(instant);
  });

  it('não inventa uma data do que não é um instante', () => {
    for (const other of [null, '', 'ontem', `${instant}abc`, '-5']) {
      expect(parseSyncTimestamp(other)).toBeNull();
    }
  });
});
