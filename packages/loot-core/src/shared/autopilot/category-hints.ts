import type { BankEntry } from './bank-entry';
import { plain } from './text';

/**
 * What a purchase is about, before it is one of the file's categories.
 *
 * The bank's codes, the merchant list and the words in a name all resolve to
 * one of these; the file's own categories are then found by name. A file that
 * renamed "Combustível" loses the cold start for fuel and nothing else: from
 * then on its own history answers (see `plan.ts`), which works by id.
 */
export type CategoryHint =
  | 'aiTools'
  | 'bankFees'
  | 'carMaintenance'
  | 'clothing'
  | 'delivery'
  | 'education'
  | 'electricity'
  | 'electronics'
  | 'fuel'
  | 'groceries'
  | 'gym'
  | 'health'
  | 'homeServices'
  | 'housing'
  | 'insurance'
  | 'interestIncome'
  | 'internet'
  | 'kids'
  | 'leisure'
  | 'loan'
  | 'otherIncome'
  | 'parking'
  | 'personalCare'
  | 'pharmacy'
  | 'pixIn'
  | 'pixOut'
  | 'restaurant'
  | 'ride'
  | 'salary'
  | 'shopping'
  | 'software'
  | 'sportsGoods'
  | 'streaming'
  | 'subscription'
  | 'taxes'
  | 'telecom'
  | 'travel'
  | 'waterGas';

/** Names a file may use for each, most specific first. Compared without accents or case. */
const CATEGORY_NAMES: Record<CategoryHint, string[]> = {
  aiTools: ['Ferramentas de IA', 'Software e aplicativos', 'Tecnologia'],
  bankFees: ['Tarifas bancárias', 'Tarifas e juros', 'Bancos'],
  carMaintenance: ['Manutenção do veículo', 'Carro', 'Veículo'],
  clothing: ['Vestuário', 'Roupas', 'Compras diversas'],
  delivery: ['Delivery', 'Restaurantes e bares', 'Restaurantes'],
  education: ['Educação', 'Cursos'],
  electricity: ['Energia elétrica', 'Luz', 'Moradia'],
  electronics: ['Eletrônicos', 'Compras diversas'],
  fuel: ['Combustível', 'Gasolina', 'Transporte'],
  groceries: ['Supermercado', 'Mercado', 'Alimentação'],
  gym: ['Academia', 'Saúde e bem-estar'],
  health: ['Consultas e plano de saúde', 'Saúde', 'Plano de saúde'],
  homeServices: ['Serviços domésticos', 'Casa'],
  housing: ['Moradia', 'Aluguel', 'Casa'],
  insurance: ['Seguros', 'Seguro'],
  interestIncome: ['Rendimentos de investimentos', 'Rendimentos'],
  internet: ['Internet residencial', 'Internet', 'Telefonia'],
  kids: ['Despesas com filhos', 'Filhos'],
  leisure: ['Passeios e eventos', 'Lazer'],
  loan: ['Financiamentos', 'Empréstimos'],
  otherIncome: ['Outras receitas', 'Outras entradas'],
  parking: ['Pedágios e estacionamento', 'Estacionamento', 'Transporte'],
  personalCare: ['Cuidados pessoais', 'Beleza'],
  pharmacy: ['Farmácia', 'Saúde'],
  pixIn: ['Pix recebido', 'Outras receitas'],
  pixOut: ['Pix enviado', 'Pix'],
  restaurant: ['Restaurantes e bares', 'Restaurantes', 'Alimentação'],
  ride: ['Transporte por aplicativo', 'Transporte'],
  salary: ['Salário'],
  shopping: ['Compras diversas', 'Compras'],
  software: ['Software e aplicativos', 'Assinaturas'],
  sportsGoods: ['Artigos esportivos', 'Compras diversas'],
  streaming: ['Streaming e entretenimento digital', 'Assinaturas'],
  subscription: ['Assinaturas', 'Streaming e entretenimento digital'],
  taxes: ['Impostos e IOF', 'Impostos'],
  telecom: ['Telefonia', 'Celular'],
  travel: ['Viagens', 'Viagem', 'Lazer'],
  waterGas: ['Água e gás', 'Água', 'Moradia'],
};

export type HintCategory = {
  id: string;
  name: string;
  isIncome: boolean;
  isHidden: boolean;
};

/** Finds the file's own category for a hint, or `null` when it has none. */
export function hintResolver(
  categories: readonly HintCategory[],
): (hint: CategoryHint) => string | null {
  const byName = new Map<string, string>();
  for (const category of categories) {
    const key = plain(category.name);
    if (!category.isHidden && !byName.has(key)) {
      byName.set(key, category.id);
    }
  }
  return hint => {
    for (const name of CATEGORY_NAMES[hint]) {
      const id = byName.get(plain(name));
      if (id) {
        return id;
      }
    }
    return null;
  };
}

/**
 * Pluggy's category codes, longest prefix first. Only codes that mean one
 * thing are here: "Shopping", "Services" and "Digital services" are families
 * the bank files a bar, a laundry and a cloud server under, so they decide
 * nothing and at most suggest (`BANK_SUGGESTIONS`).
 */
const BANK_CATEGORIES: ReadonlyArray<[string, CategoryHint]> = [
  ['0101', 'salary'],
  ['0201', 'bankFees'],
  ['0203', 'loan'],
  ['0204', 'loan'],
  ['0306', 'interestIncome'],
  ['07010001', 'internet'],
  ['0701', 'telecom'],
  ['0702', 'education'],
  ['07030003', 'personalCare'],
  ['0703', 'gym'],
  ['0704', 'leisure'],
  ['0804', 'clothing'],
  ['0805', 'kids'],
  ['0807', 'sportsGoods'],
  ['0901', 'streaming'],
  ['0902', 'streaming'],
  ['0903', 'subscription'],
  ['10', 'groceries'],
  ['1101', 'restaurant'],
  ['1102', 'delivery'],
  ['1203', 'subscription'],
  ['12', 'travel'],
  ['15', 'taxes'],
  ['16', 'bankFees'],
  ['1701', 'housing'],
  ['17020001', 'waterGas'],
  ['17020002', 'electricity'],
  ['17020003', 'waterGas'],
  ['1704', 'housing'],
  ['1802', 'pharmacy'],
  ['18', 'health'],
  ['1901', 'ride'],
  ['1902', 'ride'],
  ['1903', 'travel'],
  ['19050001', 'fuel'],
  ['19050002', 'parking'],
  ['19050003', 'parking'],
  ['19050004', 'carMaintenance'],
  ['19050005', 'carMaintenance'],
  ['19050006', 'carMaintenance'],
  ['200300000', 'health'],
  ['20', 'insurance'],
  ['21', 'leisure'],
];

/** What an ambiguous family usually is. Offered, never applied. */
const BANK_SUGGESTIONS: ReadonlyArray<[string, CategoryHint]> = [
  ['02', 'loan'],
  ['07', 'shopping'],
  ['0802', 'electronics'],
  ['08', 'shopping'],
  ['09', 'software'],
];

function byPrefix(
  table: ReadonlyArray<[string, CategoryHint]>,
  code: string,
): CategoryHint | null {
  let best: [string, CategoryHint] | null = null;
  for (const row of table) {
    if (code.startsWith(row[0]) && (!best || row[0].length > best[0].length)) {
      best = row;
    }
  }
  return best ? best[1] : null;
}

/** Card networks' merchant codes, for purchases the bank left without a category. */
const MERCHANT_CODES: ReadonlyArray<[number, number, CategoryHint]> = [
  [4111, 4121, 'ride'],
  [4131, 4131, 'travel'],
  [4511, 4511, 'travel'],
  [4722, 4722, 'travel'],
  [4784, 4784, 'parking'],
  [4812, 4814, 'telecom'],
  [4900, 4900, 'electricity'],
  [5122, 5122, 'pharmacy'],
  [5172, 5172, 'fuel'],
  [5411, 5411, 'groceries'],
  [5422, 5499, 'groceries'],
  [5541, 5542, 'fuel'],
  [5611, 5699, 'clothing'],
  [5811, 5814, 'restaurant'],
  [5912, 5912, 'pharmacy'],
  [5941, 5941, 'sportsGoods'],
  [6300, 6300, 'insurance'],
  [7011, 7011, 'travel'],
  [7230, 7230, 'personalCare'],
  [7523, 7523, 'parking'],
  [7531, 7549, 'carMaintenance'],
  [7832, 7832, 'leisure'],
  [7997, 7997, 'gym'],
  [8011, 8099, 'health'],
  [8211, 8299, 'education'],
];

/** The hint the bank's own record gives, when it is unambiguous. */
export function bankHint(
  entry: BankEntry | null,
  isOutflow: boolean,
): CategoryHint | null {
  if (entry === null) {
    return null;
  }
  // "Interests charged" covers both what the savings account earned and what
  // the card billed: the sign tells them apart.
  if (entry.categoryId?.startsWith('0202')) {
    return isOutflow ? 'bankFees' : 'interestIncome';
  }
  const fromCategory =
    entry.categoryId === null
      ? null
      : byPrefix(BANK_CATEGORIES, entry.categoryId);
  const code = entry.mcc;
  const fromCode =
    code === null
      ? null
      : (MERCHANT_CODES.find(([from, to]) => code >= from && code <= to)?.[2] ??
        null);
  // The bank files a caterer or a snack bar under groceries; the card
  // network, which knows the shop, does not.
  if (fromCategory === 'groceries' && fromCode === 'restaurant') {
    return fromCode;
  }
  return fromCategory ?? fromCode;
}

/** A guess to offer when nothing decides. */
export function bankSuggestion(entry: BankEntry | null): CategoryHint | null {
  return entry?.categoryId
    ? byPrefix(BANK_SUGGESTIONS, entry.categoryId)
    : null;
}

/** A category code broad enough to mean several things to the bank. */
export function isBroadBankCategory(categoryId: string): boolean {
  return /^(05|07|08|09|99)/.test(categoryId) && /0{6}$/.test(categoryId);
}

/** Words in a name that say what the place is. */
const NAME_WORDS: ReadonlyArray<[RegExp, CategoryHint]> = [
  [
    /\b(SUPER ?MERCAD\w*|HORTIFRUTI|ATACAD\w*|SACOLAO|MERCEARIA)\b/,
    'groceries',
  ],
  [/\b(FARMACIA|DROGARIA|DROGA\w*)\b/, 'pharmacy'],
  [/\b(AUTO ?POSTO|POSTO DE GASOLINA|POSTO|COMBUSTIVE\w*)\b/, 'fuel'],
  [/\b(ESTACIONAMENTO|ESTACIONAM|PARKING|PARK|ZONA AZUL)\b/, 'parking'],
  [/\b(PEDAGIO|SEM PARAR|CONECTCAR|VELOE)\b/, 'parking'],
  [/\b(ACADEMIA|CROSSFIT|FITNESS)\b/, 'gym'],
  [
    /\b(BARBEARIA|BARBER|SALAO|CABELEIREIR\w*|ESTETICA)\b|PERFUM/,
    'personalCare',
  ],
  [
    /\b(RESTAURANTE|LANCHONETE|PIZZARIA|CHURRASC\w*|CERVEJARIA|HAMBURGUERIA|PADARIA|CONFEITARIA|SORVETERIA|CAFETERIA|GOURMET|GRILL|BURG(UE)?R|BAR|BISTRO|QUIOSQUE|PASTELARIA|ACAI|ALIM|ALIMENTOS|ALIMENTACAO)\b/,
    'restaurant',
  ],
  [/\b(HOTEL|POUSADA|HOSTEL|LINHAS AEREAS|AIRLINES)\b/, 'travel'],
  [/\b(CLINICA|LABORATORIO|HOSPITAL|ODONTO\w*|MEDIC\w*)\b/, 'health'],
  [/\b(ESCOLA|COLEGIO|CURSO|FACULDADE|UNIVERSIDADE)\b/, 'education'],
  [/\b(OFICINA|AUTO ?PECAS|BORRACHARIA|PNEUS)\b/, 'carMaintenance'],
  [/\b(CINEMA|CINEMARK|TEATRO|INGRESSO\w*)\b/, 'leisure'],
  [/\b(LAVANDERIA)\b/, 'homeServices'],
  [/\b(SEGUROS?|SEGURADORA)\b/, 'insurance'],
];

export function nameHint(name: string): CategoryHint | null {
  const words = plain(name);
  return NAME_WORDS.find(([pattern]) => pattern.test(words))?.[1] ?? null;
}
