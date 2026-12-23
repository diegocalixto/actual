import type { ComponentType, SVGProps } from 'react';

import {
  SvgAirplane,
  SvgApparel,
  SvgBeverage,
  SvgBolt,
  SvgCalculator,
  SvgChart,
  SvgChartBar,
  SvgCloud,
  SvgCoffee,
  SvgCreditCard,
  SvgDotsHorizontalTriple,
  SvgEducation,
  SvgGift,
  SvgHeart,
  SvgHome,
  SvgInboxDownload,
  SvgLibrary,
  SvgLightBulb,
  SvgLocationFood,
  SvgLocationGasStation,
  SvgLocationShopping,
  SvgMoneyBag,
  SvgMoodHappyOutline,
  SvgPhone,
  SvgPiggyBank,
  SvgPlay,
  SvgRefresh,
  SvgSend,
  SvgShield,
  SvgShoppingCart,
  SvgTag,
  SvgTicket,
  SvgTravelBus,
  SvgTravelCar,
  SvgTravelTaxiCab,
  SvgTrophy,
  SvgUserGroup,
  SvgWallet,
  SvgWrench,
} from '@actual-app/components/icons/v1';

/**
 * A glyph for an account or a category, chosen from its name.
 *
 * Neither `AccountEntity` nor `CategoryEntity` stores an icon, so this is a
 * *presentation* guess and nothing more: it never claims the entity is of a
 * given kind, the way labelling an account "credit card" would. When no keyword
 * matches, the neutral glyph comes back — an unrecognised name gets no
 * invented meaning.
 *
 * Keywords cover Portuguese and English because a budget's categories are
 * named by whoever made it, and the demo file that ships with Actual is in
 * English while this interface is in Portuguese.
 */

export type EntityIcon = ComponentType<SVGProps<SVGSVGElement>>;

type Rule = [RegExp, EntityIcon];

/** Order matters: the first match wins, so put the specific rules first. */
const CATEGORY_RULES: Rule[] = [
  [
    /restaurant|delivery|lanch|almoc|almoç|jantar|dining|takeaway|ifood/i,
    SvgLocationFood,
  ],
  [/mercado|supermerc|grocer|market|food|aliment|feira/i, SvgShoppingCart],
  [/coffee|caf[eé]|padaria|bakery/i, SvgCoffee],
  [/bar\b|bebida|drink|beverage|cerveja/i, SvgBeverage],
  [/\bpix\b|transfer[eê]ncia/i, SvgSend],
  [/combust|fuel|gas\b|gasolina/i, SvgLocationGasStation],
  [/uber|taxi|aplicativo de transporte|transporte por/i, SvgTravelTaxiCab],
  [/ped[aá]gio|estaciona|parking|toll|carro|car\b|ve[ií]culo/i, SvgTravelCar],
  [/transport|[oô]nibus|bus\b|metr[oô]/i, SvgTravelBus],
  [
    /viage(m|ns)|travel|trip|flight|voo|f[eé]rias|hotel|passage(m|ns)/i,
    SvgAirplane,
  ],
  [
    /farm[aá]cia|pharmac|rem[eé]dio|medic|sa[uú]de|health|dentist|hospital|consulta/i,
    SvgHeart,
  ],
  [/seguro|insurance/i, SvgShield],
  [/academia|gym|fitness|esport|sport/i, SvgTrophy],
  [
    /streaming|entreteni|entertainment|lazer|leisure|cinema|movie|filme|m[uú]sica|music|jogo|game/i,
    SvgPlay,
  ],
  [/assinatura|subscri|plano|recorr/i, SvgRefresh],
  [/passeio|evento|event|show\b|ingresso/i, SvgTicket],
  [/vestu[aá]rio|clothing|roupa|apparel|cal[cç]ado|shoe|moda/i, SvgApparel],
  [
    /educa[cç]|education|curso|course|school|escola|faculdade|livro|book|estudo|study/i,
    SvgEducation,
  ],
  [/filh[oa]s?\b|crian[cç]a|child|kids|baby|beb[eê]/i, SvgUserGroup],
  [/cuidado|beleza|beauty|sal[aã]o|barbe/i, SvgMoodHappyOutline],
  [/presente|gift|doa[cç]|donation/i, SvgGift],
  [/celular|cell\b|phone|telefon|internet|telecom/i, SvgPhone],
  [/\bia\b|\bai\b|intelig[eê]ncia/i, SvgLightBulb],
  [/nuvem|cloud|software|app\b|aplicativo/i, SvgCloud],
  [/energia|electric|luz\b|power|utilit|[aá]gua|g[aá]s\b/i, SvgBolt],
  [/casa|home|moradia|aluguel|rent|housing|mortgage|hipoteca|condom/i, SvgHome],
  [/poupan|saving|reserva|emerg/i, SvgPiggyBank],
  [/tarifa|imposto|iof\b|taxa|tax\b|juro|multa|\bfee/i, SvgLibrary],
  [/financiament|empr[eé]stimo|loan|d[ií]vida|debt/i, SvgCalculator],
  [
    /sal[aá]rio|salary|renda|income|receita|dep[oó]sito|deposit|pagamento|payroll/i,
    SvgMoneyBag,
  ],
  [
    /investi|invest|a[cç][oõ]es|stock|fund|401k|ira\b|cripto|crypto|bitcoin/i,
    SvgChartBar,
  ],
  [/manuten|repair|servi[cç]o|service|conserto|tool|obra/i, SvgWrench],
  [/compras|shopping|loja|store|varejo/i, SvgLocationShopping],
  [/geral|general|outros|other|diversos|misc|extra/i, SvgDotsHorizontalTriple],
];

const ACCOUNT_RULES: Rule[] = [
  // A shield rather than a piggy bank. Both mean "savings", but the piggy is a
  // toy that collapses into a blob at 18px, while the shield keeps its shape
  // and says the thing an emergency fund is actually for: money held back and
  // protected. The category list keeps the piggy, where a spending row is
  // read at a glance and the literal picture helps more than the metaphor.
  [/poupan|saving|reserva/i, SvgShield],
  // Money arriving, not the job that produced it. A briefcase says "work";
  // a tray with an arrow into it says "this is where the pay lands", which is
  // what the account is.
  [/sal[aá]rio|salary|payroll|paycheck/i, SvgInboxDownload],
  [
    // `ira` needs a boundary on both sides: the retirement account is meant,
    // and a trailing boundary alone claims every Portuguese word that ends in
    // it — "Carteira", "Financeira", "Prateleira".
    /investi|invest|a[cç][oõ]es|stock|broker|fund|401k|\bira\b|vanguard|roth/i,
    // A rising line, not a row of bars: bars are a quantity, and an investment
    // account is read for its direction.
    SvgChart,
  ],
  [/carteira|wallet|digital|cripto|crypto|bitcoin|paypal|pix/i, SvgWallet],
  [/cart[aã]o|card|credit/i, SvgCreditCard],
  [/casa|house|home|asset|im[oó]vel|mortgage|hipoteca/i, SvgHome],
  [/dinheiro|cash|esp[eé]cie/i, SvgMoneyBag],
];

function match(rules: Rule[], name: string, fallback: EntityIcon): EntityIcon {
  for (const [pattern, Icon] of rules) {
    if (pattern.test(name)) {
      return Icon;
    }
  }

  return fallback;
}

/** Falls back to a bank-like glyph: every account is at least an account. */
export function iconForAccount(name: string): EntityIcon {
  return match(ACCOUNT_RULES, name, SvgLibrary);
}

/** Falls back to a plain tag, which claims nothing about the category. */
export function iconForCategory(name: string): EntityIcon {
  return match(CATEGORY_RULES, name, SvgTag);
}
