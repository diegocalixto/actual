/** Text helpers the autopilot shares. */

/** Uppercase, no accents, single spaces: how two spellings are compared. */
export function plain(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Letters and digits only, for keys. */
export function compact(value: string): string {
  return plain(value).replace(/[^A-Z0-9]/g, '');
}

const SMALL_WORDS = new Set([
  'a',
  'da',
  'das',
  'de',
  'del',
  'do',
  'dos',
  'du',
  'e',
  'em',
  'na',
  'no',
  'para',
  'por',
]);

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * "MARIA DA SILVA" and "Maria Da Silva" → "Maria da Silva". A name with
 * capitals of its own inside a word ("iFood", "SkylabTec") was written that
 * way and is left alone.
 */
export function titleCase(value: string): string {
  const letters = value.replace(/[^\p{L}]/gu, '');
  if (letters === '') {
    return value;
  }
  const isShouting = letters === letters.toUpperCase();
  return (value.charAt(0).toUpperCase() + value.slice(1))
    .split(' ')
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) {
        return lower;
      }
      // Initials and store acronyms stay as they are: "KD", "RJ", "M5F".
      if (!isShouting || /^[A-Z0-9]{1,2}$/.test(word) || /\d/.test(word)) {
        return word;
      }
      return word
        .split(/([-/'.])/)
        .map(part => (/^[-/'.]$/.test(part) ? part : capitalize(part)))
        .join('');
    })
    .join(' ');
}

/** Words shops use in their names, which banks print without the accent. */
const ACCENTS: Record<string, string> = {
  Acai: 'Açaí',
  Acougue: 'Açougue',
  Camarao: 'Camarão',
  Clinica: 'Clínica',
  Comercio: 'Comércio',
  Confeccoes: 'Confecções',
  Eletrica: 'Elétrica',
  Estetica: 'Estética',
  Farmacia: 'Farmácia',
  Justica: 'Justiça',
  Laboratorio: 'Laboratório',
  Moveis: 'Móveis',
  Otica: 'Ótica',
  Pao: 'Pão',
  Praca: 'Praça',
  Sao: 'São',
  Servico: 'Serviço',
  Servicos: 'Serviços',
  Uniao: 'União',
  Veiculos: 'Veículos',
};

export function accented(name: string): string {
  return name
    .split(' ')
    .map(word => (Object.hasOwn(ACCENTS, word) ? ACCENTS[word] : word))
    .join(' ');
}
