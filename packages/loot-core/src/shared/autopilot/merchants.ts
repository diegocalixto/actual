import type { CategoryHint } from './category-hints';
import { accented, compact, plain, titleCase } from './text';

/**
 * From what the bank prints to a name a person would say.
 *
 * Itaú prints the merchant, the city and the country in one run
 * ("RUNPOD.IOAUSTINUSA", "EC *SHELLBOXCAMPINASBRA"); Nubank prints the same shop
 * another way ("Runpod.Io", "Ec *Shellbox"). Each spelling used to become its
 * own payee, so what was learned about one said nothing about the other, and
 * the lists read like a statement. Here every spelling of a place resolves to
 * one name and one key.
 */

type KnownMerchant = {
  /** Tested against the printed text, uppercase and without accents. */
  pattern: RegExp;
  name: string;
  hint?: CategoryHint;
  /**
   * For a place that sells everything: used only when the bank's own record
   * of the purchase does not say anything more precise.
   */
  usually?: CategoryHint;
  /**
   * A line the bank writes about itself (a tax, a fee, interest), not a place
   * money was spent at.
   */
  isBankLine?: boolean;
};

/** The one name for everything a bank charges for paying late. */
export const LATE_FEES = 'Juros e multa';

/** First match wins, so the specific comes before the general. */
const KNOWN_MERCHANTS: readonly KnownMerchant[] = [
  // What banks write about themselves.
  {
    pattern: /^(REPASSE DE )?IOF\b/,
    name: 'IOF',
    hint: 'taxes',
    isBankLine: true,
  },
  {
    pattern:
      /^(JUROS (DE|DA)|MULTA\b|ENCARGOS?|SALDO EM ATRASO|CREDITO DE ATRASO|ENCERRAMENTO DE DIVIDA)/,
    name: LATE_FEES,
    hint: 'bankFees',
    isBankLine: true,
  },
  {
    pattern: /ANUIDADE/,
    name: 'Anuidade do cartão',
    hint: 'bankFees',
    isBankLine: true,
  },
  {
    pattern: /REND PAGO APLIC|REMUNER BASICA|JUROS -?ANIV|^RENDIMENTOS?\b/,
    name: 'Rendimento da conta',
    hint: 'interestIncome',
    isBankLine: true,
  },
  {
    pattern:
      /^(PAGAMENTO (RECEBIDO|COM SALDO|EFETUADO|DE FATURA)|FATURA PAGA|PAGTO FATURA)\b/,
    name: 'Pagamento da fatura',
    isBankLine: true,
  },
  {
    pattern:
      /^(CREDITO LIBERADO PARA PIX|VALOR ADICIONADO (NA CONTA|PARA PIX))/,
    name: 'Pix no crédito',
    isBankLine: true,
  },

  // Subscriptions.
  { pattern: /IFOOD CLUB/, name: 'iFood Club', hint: 'subscription' },
  { pattern: /SPOTIFY/, name: 'Spotify', hint: 'subscription' },
  { pattern: /NETFLIX/, name: 'Netflix', hint: 'streaming' },
  { pattern: /YOUTUBE ?PREMIUM/, name: 'YouTube Premium', hint: 'streaming' },
  { pattern: /DISNEY ?(PLUS|\+)/, name: 'Disney+', hint: 'streaming' },
  { pattern: /GLOBOPLAY/, name: 'Globoplay', hint: 'streaming' },
  { pattern: /PARAMOUNT ?(PLUS|\+)/, name: 'Paramount+', hint: 'streaming' },
  { pattern: /CRUNCHYROLL/, name: 'Crunchyroll', hint: 'streaming' },
  { pattern: /DEEZER/, name: 'Deezer', hint: 'streaming' },
  { pattern: /\b(HBO|MAX\.COM)\b/, name: 'Max', hint: 'streaming' },
  {
    pattern: /AMAZON ?PRIME|PRIME ?VIDEO/,
    name: 'Amazon Prime',
    hint: 'streaming',
  },
  { pattern: /CHESS\.COM/, name: 'Chess.com', hint: 'streaming' },
  { pattern: /APPLE\.COM/, name: 'Apple', hint: 'subscription' },
  { pattern: /GOOGLE ONE/, name: 'Google One', hint: 'subscription' },
  {
    pattern: /ANTHROPIC.*CLAUDE|CLAUDE\.AI/,
    name: 'Claude',
    hint: 'subscription',
  },
  { pattern: /CHATGPT/, name: 'ChatGPT', hint: 'subscription' },
  { pattern: /GROK|X\.?AI LLC/, name: 'Grok', hint: 'subscription' },
  { pattern: /SUNO ?INC/, name: 'Suno', hint: 'subscription' },
  { pattern: /CURSOR,? ?AI|CURSOR\.COM/, name: 'Cursor', hint: 'software' },
  { pattern: /MICROSOFT/, name: 'Microsoft', hint: 'subscription' },
  { pattern: /PERPLEXITY/, name: 'Perplexity', hint: 'subscription' },
  { pattern: /MIDJOURNEY/, name: 'Midjourney', hint: 'aiTools' },
  { pattern: /HIGGSFIELD/, name: 'Higgsfield', hint: 'aiTools' },
  { pattern: /RUNWAY ?ML|RUNWAYML/, name: 'Runway', hint: 'aiTools' },
  { pattern: /KLING ?AI|KLINGAI/, name: 'Kling', hint: 'aiTools' },
  { pattern: /FREEPIK/, name: 'Freepik', hint: 'software' },
  { pattern: /\bCANVA\b/, name: 'Canva', hint: 'software' },
  { pattern: /\bADOBE\b/, name: 'Adobe', hint: 'software' },
  { pattern: /\bNOTION\b/, name: 'Notion', hint: 'software' },
  { pattern: /ESCAVADOR/, name: 'Escavador', hint: 'subscription' },
  {
    pattern: /SMILES ?CLUBE|CLUBE ?SMILES/,
    name: 'Clube Smiles',
    hint: 'subscription',
  },

  // Tools billed by use.
  { pattern: /RUNPOD/, name: 'RunPod', hint: 'aiTools' },
  { pattern: /FAL FEATURES|FAL\.AI/, name: 'fal.ai', hint: 'aiTools' },
  { pattern: /ELEVENLABS/, name: 'ElevenLabs', hint: 'aiTools' },
  { pattern: /OPENROUTER/, name: 'OpenRouter', hint: 'aiTools' },
  { pattern: /ORCAROUTER/, name: 'OrcaRouter', hint: 'aiTools' },
  { pattern: /ANTHROPIC/, name: 'Anthropic', hint: 'aiTools' },
  { pattern: /OPENAI/, name: 'OpenAI', hint: 'aiTools' },
  { pattern: /REPLICATE/, name: 'Replicate', hint: 'aiTools' },
  { pattern: /VULTR/, name: 'Vultr', hint: 'software' },
  { pattern: /DIGITALOCEAN/, name: 'DigitalOcean', hint: 'software' },
  { pattern: /GITHUB/, name: 'GitHub', hint: 'software' },
  { pattern: /HOSTINGER/, name: 'Hostinger', hint: 'software' },
  { pattern: /CLOUDFLARE/, name: 'Cloudflare', hint: 'software' },
  { pattern: /UPWORK/, name: 'Upwork', hint: 'software' },
  { pattern: /FIVERR/, name: 'Fiverr', hint: 'software' },

  // Food.
  { pattern: /^IFD ?\*|IFOOD/, name: 'iFood', hint: 'delivery' },
  { pattern: /ZE DELIVERY/, name: 'Zé Delivery', hint: 'delivery' },
  { pattern: /RAPPI/, name: 'Rappi', hint: 'delivery' },
  { pattern: /99 ?FOOD/, name: '99Food', hint: 'delivery' },
  { pattern: /\bZAMP\b|BURGER KING/, name: 'Burger King', hint: 'restaurant' },
  {
    pattern: /ARCOS DOURADOS|MC ?DONALD/,
    name: "McDonald's",
    hint: 'restaurant',
  },
  { pattern: /\bBOB'?S\b/, name: "Bob's", hint: 'restaurant' },
  { pattern: /OUTBACK/, name: 'Outback', hint: 'restaurant' },
  { pattern: /\bSUBWAY\b/, name: 'Subway', hint: 'restaurant' },
  { pattern: /\bKFC\b/, name: 'KFC', hint: 'restaurant' },
  { pattern: /HABIB'?S/, name: "Habib's", hint: 'restaurant' },
  { pattern: /GIRAFFAS/, name: 'Giraffas', hint: 'restaurant' },
  { pattern: /SPOLETO/, name: 'Spoleto', hint: 'restaurant' },
  { pattern: /STARBUCKS/, name: 'Starbucks', hint: 'restaurant' },
  { pattern: /PIZZA HUT/, name: 'Pizza Hut', hint: 'restaurant' },
  { pattern: /DOMINO'?S/, name: "Domino's", hint: 'restaurant' },
  { pattern: /CARREFOUR/, name: 'Carrefour', hint: 'groceries' },
  { pattern: /ASSAI/, name: 'Assaí', hint: 'groceries' },
  { pattern: /GUANABARA/, name: 'Guanabara', hint: 'groceries' },
  { pattern: /PREZUNIC/, name: 'Prezunic', hint: 'groceries' },
  { pattern: /ATACADAO/, name: 'Atacadão', hint: 'groceries' },
  { pattern: /PAO DE ACUCAR/, name: 'Pão de Açúcar', hint: 'groceries' },
  { pattern: /HORTIFRUTI/, name: 'Hortifruti', hint: 'groceries' },

  // Getting around.
  { pattern: /SHELL ?BOX/, name: 'Shell Box', hint: 'fuel' },
  { pattern: /ABASTECE ?AI/, name: 'Abastece Aí', hint: 'fuel' },
  { pattern: /IPIRANGA/, name: 'Ipiranga', hint: 'fuel' },
  { pattern: /UBER ?EATS/, name: 'Uber Eats', hint: 'delivery' },
  { pattern: /\bUBER/, name: 'Uber', hint: 'ride' },
  { pattern: /\b99 ?(APP|TAXI|POP|TECNOLOGIA)\b/, name: '99', hint: 'ride' },
  { pattern: /SEM PARAR/, name: 'Sem Parar', hint: 'parking' },
  { pattern: /ESTAPAR/, name: 'Estapar', hint: 'parking' },

  // Travel.
  { pattern: /AZUL LINHAS/, name: 'Azul', hint: 'travel' },
  { pattern: /LATAM/, name: 'LATAM', hint: 'travel' },
  { pattern: /^GOL\b|^GOL ?LINHAS|GOL LINHAS/, name: 'GOL', hint: 'travel' },
  { pattern: /DECOLAR/, name: 'Decolar', hint: 'travel' },
  { pattern: /BOOKING/, name: 'Booking', hint: 'travel' },
  { pattern: /AIRBNB/, name: 'Airbnb', hint: 'travel' },

  // Health, home, shops.
  { pattern: /DROGA ?RAIA/, name: 'Droga Raia', hint: 'pharmacy' },
  { pattern: /DROGASIL/, name: 'Drogasil', hint: 'pharmacy' },
  {
    pattern: /DROGARIAS? PACHECO/,
    name: 'Drogarias Pacheco',
    hint: 'pharmacy',
  },
  {
    pattern: /DROGARIA SAO PAULO/,
    name: 'Drogaria São Paulo',
    hint: 'pharmacy',
  },
  { pattern: /PAGUE ?MENOS/, name: 'Pague Menos', hint: 'pharmacy' },
  { pattern: /\bVENANCIO\b/, name: 'Venâncio', hint: 'pharmacy' },
  { pattern: /UNIMED/, name: 'Unimed', hint: 'health' },
  { pattern: /SMART ?FIT/, name: 'Smart Fit', hint: 'gym' },
  {
    pattern: /ITAU SEGUROS|SEGURO CARTAO/,
    name: 'Itaú Seguros',
    hint: 'insurance',
  },
  { pattern: /PORTOSEG/, name: 'Portoseg' },
  { pattern: /CENTAURO/, name: 'Centauro', hint: 'sportsGoods' },
  { pattern: /DECATHLON/, name: 'Decathlon', hint: 'sportsGoods' },
  { pattern: /NETSHOES/, name: 'Netshoes', hint: 'sportsGoods' },
  { pattern: /\bRENNER\b/, name: 'Renner', hint: 'clothing' },
  { pattern: /RIACHUELO/, name: 'Riachuelo', hint: 'clothing' },
  { pattern: /^VIVO\b|\bVIVO EASY\b/, name: 'Vivo', hint: 'telecom' },
  { pattern: /^CLARO\b/, name: 'Claro', hint: 'telecom' },
  { pattern: /^TIM\b/, name: 'TIM', hint: 'telecom' },
  {
    pattern: /MERCADO ?LIVRE/,
    name: 'Mercado Livre',
    usually: 'shopping',
  },
  { pattern: /\bSHPP\b|SHOPEE/, name: 'Shopee', usually: 'shopping' },
  { pattern: /ALIEXPRESS/, name: 'AliExpress', usually: 'shopping' },
  { pattern: /\bSHEIN\b/, name: 'Shein', hint: 'clothing' },
  { pattern: /MAGALU|MAGAZINE LUIZA/, name: 'Magalu', usually: 'shopping' },
  { pattern: /AMAZON/, name: 'Amazon', usually: 'shopping' },
  { pattern: /AMERICANAS/, name: 'Americanas', usually: 'shopping' },
];

/**
 * What stands before the star names whoever processed the card ("EC *",
 * "PTY*", "Jim.com*"), and after it comes the shop. When nothing readable
 * follows, the part before is all there is.
 */
function afterStar(name: string): string {
  const star = name.indexOf('*');
  if (star === -1) {
    return name;
  }
  const shop = name.slice(star + 1).trim();
  return compact(shop).length >= 4 ? shop : name.slice(0, star).trim();
}

/**
 * Itaú's own statement cuts the name after a few letters and glues the day to
 * it: "PIX TRANSF Marina 20/09", "PAY Posto 20/09", "PIX QRS PADARIA DO20/09".
 */
const STATEMENT_LINE =
  /^(?:PIX\s+(?:TRANSF|QRS)|DEV\s+PIX|PAY)\s+(.+?)\s*\d{2}\/\d{2}$/i;
/** What stands in front of the name on the other lines a statement prints. */
const STATEMENT_PREFIX =
  /^(?:PAG(?:TO)?\s+BOLETO|PIX\s+(?:DEVOLVIDO|ENVIADO|RECEBIDO)|PIX|COMPRA\s+D[EÉ]BITO|(?:ESTORNO|REEMBOLSO|DEVOLU[CÇ][AÃ]O)(?:\s+D[EAO])?)\s+/i;
const INSTALLMENT = /\s*\d{1,2}\/\d{1,2}$/;
const COMPANY_SUFFIX =
  /[\s,.-]+(LTDA?|S\s?\.?\s?\/?\s?A|EIRELI|MEI|EPP|ME|CIA)\.?$/i;
/** What a cut leaves dangling: "Posto de Gasolina do N", "Camarao E". */
const DANGLING = /(\s+(e|de|d[aeo]s?|\p{L}))+$/iu;
/** A store number, or the document some small companies carry in their name. */
const TRAILING_CODE = /[\s-]+[A-Z]?\d{2,}$/i;
const LEADING_DOCUMENT = /^\d{6,}\s*/;

/**
 * Cities card networks append, as they print them (cut at 13 letters). A
 * short list on purpose: a city missing here leaves a name a little longer,
 * while a wrong cut would eat a real one.
 */
const CITIES = [
  'RIO DE JANEIRO',
  'RIO DE JANEIR',
  'RIO DE JANEI',
  'NOVA IGUACU',
  'BELFORD ROXO',
  'DUQUE DE CAXIAS',
  'DUQUE DE CAXI',
  'SAO JOAO DE MERITI',
  'SAO JOAO DE M',
  'NILOPOLIS',
  'MESQUITA',
  'QUEIMADOS',
  'JAPERI',
  'SEROPEDICA',
  'ITAGUAI',
  'NITEROI',
  'SAO GONCALO',
  'MACAE',
  'PETROPOLIS',
  'TERESOPOLIS',
  'VOLTA REDONDA',
  'ANGRA DOS REIS',
  'CABO FRIO',
  'SAO PAULO',
  'SAO JOSE DOS CAMPOS',
  'SAO JOSE DOS',
  'GUARULHOS',
  'CAMPINAS',
  'SANTOS',
  'OSASCO',
  'BARUERI',
  'COTIA',
  'SANTO ANDRE',
  'SAO BERNARDO',
  'RIBEIRAO PRETO',
  'SOROCABA',
  'BELO HORIZONTE',
  'BELO HORIZONT',
  'CONTAGEM',
  'UBERLANDIA',
  'VITORIA',
  'VILA VELHA',
  'CURITIBA',
  'LONDRINA',
  'PORTO ALEGRE',
  'FLORIANOPOLIS',
  'JOINVILLE',
  'BRASILIA',
  'GOIANIA',
  'CUIABA',
  'CAMPO GRANDE',
  'SALVADOR',
  'RECIFE',
  'OLINDA',
  'FORTALEZA',
  'NATAL',
  'JOAO PESSOA',
  'MACEIO',
  'ARACAJU',
  'TERESINA',
  'SAO LUIS',
  'BELEM',
  'MANAUS',
  'SANTAREM',
  'PORTO VELHO',
  'BOA VISTA',
  'MACAPA',
  'PALMAS',
].sort((a, b) => b.length - a.length);

const COUNTRY = /(BRA|USA|IRL|GBR|NLD|LUX|SGP|DEU|CAN|EST|PRT|ESP|ARG)$/;

/** The city and the country the network glued to the end of a name. */
function stripPlace(name: string): string {
  const withoutCountry = name.replace(COUNTRY, '').trim();
  if (withoutCountry === name || withoutCountry.length < 3) {
    return name;
  }
  const flat = plain(withoutCountry);
  for (const city of CITIES) {
    if (flat.endsWith(city) && flat.length > city.length + 2) {
      return withoutCountry.slice(0, flat.length - city.length).trim();
    }
  }
  return name === name.toUpperCase() ? withoutCountry : name;
}

/** A legal name says the trade after the name: "Portal S/A - Crédito e ...". */
function shorten(name: string): string {
  if (name.length <= 28) {
    return name;
  }
  const head = name.split(/\s+-\s+|,\s/)[0].trim();
  return compact(head).length >= 4 ? head : name;
}

export type MerchantName = {
  /** The name to show. */
  name: string;
  /** Same key, same place. */
  key: string;
  hint: CategoryHint | null;
  /** What it usually sells, for a place that sells everything. */
  usually: CategoryHint | null;
  /** Recognized by the list above, so the name is certain. */
  isKnown: boolean;
  isBankLine: boolean;
  /** The bank cut it short: it may be the start of a longer name. */
  isCut: boolean;
};

/** Money coming back: the name that follows is where it had gone. */
const REFUND = /^(?:ESTORNO|DEVOLUCAO|REEMBOLSO|PIX DEVOLVIDO|DEV PIX)\b/;

/** The entry gives back something spent before. */
export function isRefund(printed: string): boolean {
  return REFUND.test(plain(printed));
}

function findKnown(shouted: string): KnownMerchant | undefined {
  const text = shouted.replace(/^ESTORNO\s+(?:DE\s+|D[AO]\s+)?/, '');
  return KNOWN_MERCHANTS.find(entry => entry.pattern.test(text));
}

function fromKnown(known: KnownMerchant): MerchantName {
  return {
    name: known.name,
    key: compact(known.name),
    hint: known.hint ?? null,
    usually: known.usually ?? null,
    isKnown: true,
    isBankLine: Boolean(known.isBankLine),
    isCut: false,
  };
}

export function readMerchant(printed: string): MerchantName {
  const text = printed.replace(/\s+/g, ' ').trim();
  const known = findKnown(plain(text));
  if (known) {
    return fromKnown(known);
  }

  const line = STATEMENT_LINE.exec(text);
  let name = text;
  if (line) {
    name = line[1];
  } else if (!NOT_A_NAME.has(compact(text))) {
    name = text.replace(STATEMENT_PREFIX, '');
  }
  name = stripPlace(afterStar(name).replace(INSTALLMENT, '').trim());
  name = shorten(name.replace(LEADING_DOCUMENT, ''))
    .replace(COMPANY_SUFFIX, '')
    .replace(TRAILING_CODE, '')
    .replace(/[\s*,.-]+$/, '')
    .trim();
  const whole = name.replace(DANGLING, '');
  if (compact(whole).length >= 5) {
    name = whole;
  }
  if (compact(name).length < 2) {
    name = text;
  }
  // The name may only have become recognizable once the city was off it.
  const cleaned = findKnown(plain(name));
  if (cleaned) {
    return fromKnown(cleaned);
  }

  return {
    name: accented(titleCase(name)),
    key: compact(name),
    hint: null,
    usually: null,
    isKnown: false,
    isBankLine: false,
    isCut: line !== null,
  };
}

/** Words that name an operation rather than anyone, so they identify no one. */
const NOT_A_NAME = new Set([
  '',
  'NULL',
  'PIX',
  'PIXRECEBIDO',
  'PIXENVIADO',
  'TED',
  'DOC',
  'SAQUE',
  'DEPOSITO',
  'COMPRA',
  'TRANSFERENCIA',
  'TRANSFERENCIARECEBIDA',
  'TRANSFERENCIAENVIADA',
  'STARTINGBALANCE',
]);

export function isNameless(key: string): boolean {
  return key.length < 3 || NOT_A_NAME.has(key);
}
