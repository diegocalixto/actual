import { UNCATEGORIZED_ID } from '@actual-app/core/shared/month-indicators';

import type { GlyphName } from './Glyph';

/** How something looks wherever it appears: its drawing and its own colour. */
export type Look = { glyph: GlyphName; color: string };

const look = (glyph: GlyphName, color: string): Look => ({ glyph, color });

/**
 * Every colour carries white, so each clears 3:1 against it at the lighter end
 * of its tile; and each is seen again as a ring or a slice on the dark ground,
 * where it clears 3:1 too. `looks.test.ts` holds them to both.
 */
const LOOKS = {
  meal: look('meal', '#dc5d24'),
  burger: look('burger', '#d9480f'),
  cart: look('cart', '#27894b'),
  coffee: look('coffee', '#a9681c'),
  beer: look('beer', '#b5429e'),
  exchange: look('exchange', '#0e8f83'),
  fuel: look('fuel', '#d6373f'),
  ride: look('ride', '#5a63d8'),
  parking: look('parking', '#3576de'),
  bus: look('bus', '#0b87a8'),
  plane: look('plane', '#0e8bbf'),
  pill: look('pill', '#d8437b'),
  heart: look('heart', '#c93a5e'),
  shield: look('shield', '#3b6fd6'),
  dumbbell: look('dumbbell', '#6c8a12'),
  ball: look('ball', '#3d8f3a'),
  screen: look('screen', '#c2388f'),
  loop: look('loop', '#7c4df0'),
  ticket: look('ticket', '#d2621c'),
  shirt: look('shirt', '#bf4a86'),
  mortarboard: look('mortarboard', '#5363cf'),
  children: look('children', '#b26e07'),
  scissors: look('scissors', '#9b4fc4'),
  gift: look('gift', '#d23b4e'),
  phone: look('phone', '#0a8a9c'),
  wifi: look('wifi', '#0b87a8'),
  spark: look('spark', '#6b52e8'),
  apps: look('apps', '#2e7bd1'),
  cloud: look('cloud', '#2c86c9'),
  bolt: look('bolt', '#a87205'),
  drop: look('drop', '#1583c7'),
  house: look('house', '#14866b'),
  broom: look('broom', '#4d8a2e'),
  coin: look('coin', '#27894b'),
  bank: look('bank', '#5c6b82'),
  tax: look('tax', '#776f8f'),
  calculator: look('calculator', '#4f6fa8'),
  banknote: look('banknote', '#1c9153'),
  growth: look('growth', '#188f62'),
  inflow: look('inflow', '#23925a'),
  bag: look('bag', '#b8457f'),
  dots: look('dots', '#5e6c84'),
  wrench: look('wrench', '#5c6b82'),
  store: look('store', '#5a6a83'),
  person: look('person', '#0e8f83'),
  music: look('music', '#b23aa6'),
  pawn: look('pawn', '#5e7a34'),
  lens: look('lens', '#4b6fb5'),
} as const satisfies Partial<Record<GlyphName, Look>>;

/** No category at all: a question, in no colour of its own. */
const UNKNOWN = look('question', '#77705e');

/** For what no rule recognizes: a colour that stays the same, and no claim. */
const UNNAMED_COLORS = [
  '#7c4df0',
  '#0e8f83',
  '#c2388f',
  '#2e7bd1',
  '#a9681c',
  '#5e7a34',
] as const;

type Rule = readonly [RegExp, Look];

/**
 * A category's look, read off its name. `CategoryEntity` stores neither an
 * icon nor a colour, and a budget's categories are named by whoever made it:
 * the words cover Portuguese and English, the first match wins, so the
 * specific ones come first.
 */
const CATEGORY_RULES: readonly Rule[] = [
  [
    /pix recebid|recuperac|recuperaç|reembols|refund|outras receitas/i,
    LOOKS.inflow,
  ],
  [/\bpix\b|transfer[eê]ncia/i, LOOKS.exchange],
  [
    /rendiment|dividend|investi|invest|a[cç][oõ]es\b|stock|fund\b|cripto|crypto/i,
    LOOKS.growth,
  ],
  [/sal[aá]rio|salary|payroll|paycheck|b[oô]nus/i, LOOKS.banknote],
  [/delivery|takeaway|ifood/i, LOOKS.burger],
  [/restaurant|jantar|almo[cç]o|dining|refei/i, LOOKS.meal],
  [/caf[eé]|coffee|padaria|bakery|lanche/i, LOOKS.coffee],
  [/\bbar(es)?\b|bebida|drink|beverage|cerveja/i, LOOKS.beer],
  [/mercado|grocer|market|food|aliment|feira|hortifruti/i, LOOKS.cart],
  [/combust|gasolina|\bfuel|\bgas\b(?!.*[aá]gua)/i, LOOKS.fuel],
  [/ped[aá]gio|estaciona|parking|\btoll/i, LOOKS.parking],
  [/uber|t[aá]xi|transporte por/i, LOOKS.ride],
  [/manuten|oficina|repair|conserto|\bauto\b/i, LOOKS.wrench],
  [/transport|[oô]nibus|\bbus\b|metr[oô]|\btrem\b/i, LOOKS.bus],
  [/\bcarro|\bcar\b|ve[ií]culo|vehicle/i, LOOKS.ride],
  [
    /viage(m|ns)|travel|\btrip|flight|\bvoo|f[eé]rias|vacation|hotel|passage(m|ns)/i,
    LOOKS.plane,
  ],
  [/farm[aá]c|pharmac|rem[eé]dio|medicine|medicament/i, LOOKS.pill],
  [/sa[uú]de|health|m[eé]dic|dentist|hospital|consulta|exame/i, LOOKS.heart],
  [/seguro|insurance/i, LOOKS.shield],
  [/academia|\bgym\b|fitness/i, LOOKS.dumbbell],
  [/esport|sport|futebol/i, LOOKS.ball],
  [
    /streaming|entreteni|entertainment|lazer|leisure|cinema|movie|filme|jogo|game/i,
    LOOKS.screen,
  ],
  [/m[uú]sica|music/i, LOOKS.music],
  [/assinatura|subscri|mensalidade|recorr/i, LOOKS.loop],
  [/passeio|evento|\bevent|\bshow|ingresso/i, LOOKS.ticket],
  [
    /vestu[aá]rio|clothing|roupa|apparel|cal[cç]ado|\bshoe|\bmoda/i,
    LOOKS.shirt,
  ],
  [
    /educa[cç]|education|\bcurso|course|school|escola|faculdade|livro|\bbook|estudo|stud(y|ies)/i,
    LOOKS.mortarboard,
  ],
  [/filh[oa]s?\b|crian[cç]a|child|\bkids?\b|baby|beb[eê]/i, LOOKS.children],
  [/cuidado|beleza|beauty|sal[aã]o|barbe|hair/i, LOOKS.scissors],
  [/presente|\bgift|doa[cç]|donation/i, LOOKS.gift],
  [/internet|wi-?fi|banda larga/i, LOOKS.wifi],
  [/celular|\bcell\b|phone|telefon|telecom/i, LOOKS.phone],
  [/\bia\b|\bai\b|intelig[eê]ncia/i, LOOKS.spark],
  [/nuvem|\bcloud/i, LOOKS.cloud],
  [/software|\bapps?\b|aplicativo|tecnolog/i, LOOKS.apps],
  [/energia|electric|el[eé]tric|\bluz\b|\bpower\b|utilit/i, LOOKS.bolt],
  [/[aá]gua|\bwater|\bg[aá]s\b/i, LOOKS.drop],
  [/dom[eé]stic|limpeza|cleaning|faxina/i, LOOKS.broom],
  [
    /\bcasa\b|\bhome\b|moradia|aluguel|\brent\b|housing|mortgage|hipoteca|condom/i,
    LOOKS.house,
  ],
  [
    /poupan|saving|reserva|emerg[eê]n|starting balance|saldo inicial/i,
    LOOKS.coin,
  ],
  [/imposto|\biof\b|\btax|tribut|ipva|iptu/i, LOOKS.tax],
  [/tarifa|juro|multa|\bfees?\b|anuidade|banc[aá]ri/i, LOOKS.bank],
  [/financiament|empr[eé]stimo|\bloan|d[ií]vida|\bdebt/i, LOOKS.calculator],
  [/renda|receita|income|dep[oó]sito|deposit/i, LOOKS.inflow],
  [/compra|shopping|\bloja|\bstore|varejo/i, LOOKS.bag],
  [/servi[cç]o|service|\bbills?\b/i, LOOKS.store],
  [/geral|general|outr[oa]s|\bother|diverso|\bmisc|extra/i, LOOKS.dots],
];

/**
 * A service that charges by itself says what it is by its name, and "every
 * subscription" is one category: without this, a dozen of them would all be
 * drawn the same.
 */
const MERCHANT_RULES: readonly Rule[] = [
  [
    /claude|anthropic|openai|chat ?gpt|\bgrok\b|gemini|copilot|midjourney|perplexity|cursor/i,
    LOOKS.spark,
  ],
  [/spotify|deezer|\btidal\b|\bsuno\b|apple music|youtube music/i, LOOKS.music],
  [
    /youtube|netflix|prime video|disney|globoplay|\bhbo\b|paramount|crunchyroll|twitch|steam|playstation|xbox|nintendo/i,
    LOOKS.screen,
  ],
  [/chess|xadrez/i, LOOKS.pawn],
  [
    /vultr|amazon web|\baws\b|digital ?ocean|hetzner|cloudflare|hostinger|icloud|dropbox|google one/i,
    LOOKS.cloud,
  ],
  [/smiles|latam|\bazul\b|livelo|decolar|airbnb|booking/i, LOOKS.plane],
  [/segur|insur/i, LOOKS.shield],
  [/ifood|rappi/i, LOOKS.burger],
  [/\buber\b|\b99(app|pop)?\b/i, LOOKS.ride],
  [/smart ?fit|blue ?fit|wellhub|gympass/i, LOOKS.dumbbell],
  [/microsoft|adobe|google|github|notion|canva|figma/i, LOOKS.apps],
  [/\bapple\b|itunes|\bclaro\b|\bvivo\b|\btim\b/i, LOOKS.phone],
  [/escavador|jusbrasil|serasa/i, LOOKS.lens],
  [/amazon|mercado livre|shopee|magalu/i, LOOKS.bag],
];

const findRule = (rules: readonly Rule[], name: string) =>
  rules.find(([words]) => words.test(name))?.[1] ?? null;

/** FNV-1a. Small, stable, and not trying to be a cryptographic hash. */
function hashOf(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * The same category looks the same on every screen, on the phone and on the
 * desktop: one definition, asked with whatever of it is at hand.
 */
export function lookForCategory(category: {
  id: string | null | undefined;
  name: string | null | undefined;
}): Look {
  const { id, name } = category;
  if (!id || id === UNCATEGORIZED_ID || !name) {
    return UNKNOWN;
  }
  return (
    findRule(CATEGORY_RULES, name) ??
    look('tag', UNNAMED_COLORS[hashOf(id) % UNNAMED_COLORS.length])
  );
}

/** A place that charges: what the service is, else the kind of spending. */
export function lookForMerchant(
  merchant: string | null,
  category: { id: string | null; name: string | null },
  /** With neither to go by: a charge that repeats, unless told otherwise. */
  unknown: Look = LOOKS.loop,
): Look {
  return (
    (merchant && findRule(MERCHANT_RULES, merchant)) ||
    (category.name === null ? unknown : lookForCategory(category))
  );
}

export const LOOK = LOOKS;

/** The lines of a form that are neither a place, a category nor a bank. */
export const FIELD_LOOK = {
  amount: look('banknote', '#1c9153'),
  date: look('calendar', '#2e7bd1'),
  repeat: look('loop', '#7c4df0'),
  note: look('note', '#a87205'),
  cleared: look('check', '#23925a'),
  split: look('split', '#5c6b82'),
  rule: look('sliders', '#7a6aa8'),
  entries: look('receipt', '#a8620e'),
  bank: look('bank', '#2c70d8'),
  import: look('download', '#14866b'),
  hide: look('eye', '#5c6b82'),
  advanced: look('wrench', '#5c6b82'),
  remove: look('trash', '#c93a43'),
} as const;
