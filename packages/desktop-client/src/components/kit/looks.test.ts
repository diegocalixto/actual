import { FIELD_LOOK, LOOK, lookForCategory, lookForMerchant } from './looks';
import { PLACE_COLORS } from './places';

/** WCAG 2.1 relative luminance of "#rrggbb". */
function luminance(channels: readonly number[]): number {
  const [r, g, b] = channels.map(value => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const channelsOf = (hex: string) =>
  [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));

/** `color-mix(in srgb, <color> 90%, #ffffff)`: the lighter end of a tile. */
const lightest = (hex: string) =>
  channelsOf(hex).map(value => value * 0.9 + 255 * 0.1);

function contrast(one: readonly number[], other: readonly number[]): number {
  const [dark, light] = [luminance(one), luminance(other)].sort(
    (a, b) => a - b,
  );
  return (light + 0.05) / (dark + 0.05);
}

const WHITE = [255, 255, 255];
const CANVAS = channelsOf('#070a10');

describe('the colours of the drawings', () => {
  it.each([...Object.entries(LOOK), ...Object.entries(FIELD_LOOK)])(
    '%s carries white and stands out on the ground',
    (_, { color }) => {
      expect(contrast(lightest(color), WHITE)).toBeGreaterThanOrEqual(3);
      expect(contrast(channelsOf(color), CANVAS)).toBeGreaterThanOrEqual(3);
    },
  );

  it.each(Object.entries(PLACE_COLORS))(
    'small white type is read on %s',
    (_, { top, bottom }) => {
      expect(contrast(channelsOf(top), WHITE)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(channelsOf(bottom), WHITE)).toBeGreaterThanOrEqual(4.5);
    },
  );
});

describe('lookForCategory', () => {
  const look = (name: string) => lookForCategory({ id: 'x', name }).glyph;

  it('reads what a category is off its name', () => {
    expect(look('Restaurantes e bares')).toBe('meal');
    expect(look('Supermercado')).toBe('cart');
    expect(look('Água e gás')).toBe('drop');
    expect(look('Pix enviado')).toBe('exchange');
    expect(look('Pix recebido')).toBe('inflow');
    expect(look('Groceries')).toBe('cart');
  });

  it('asks about what has no category', () => {
    expect(lookForCategory({ id: null, name: null }).glyph).toBe('question');
    expect(
      lookForCategory({ id: 'uncategorized', name: 'Sem categoria' }).glyph,
    ).toBe('question');
  });

  it('gives one it does not know the same colour every time', () => {
    const first = lookForCategory({ id: 'abc', name: 'Zzz' });
    expect(first.glyph).toBe('tag');
    expect(lookForCategory({ id: 'abc', name: 'Yyy' })).toEqual(first);
  });
});

describe('lookForMerchant', () => {
  const subscriptions = { id: 'x', name: 'Assinaturas' };

  it('goes by the service before the category', () => {
    expect(lookForMerchant('Spotify', subscriptions).glyph).toBe('music');
    expect(lookForMerchant('Loja da esquina', subscriptions).glyph).toBe(
      'loop',
    );
  });

  it('falls back on what it is told', () => {
    const nothing = { id: null, name: null };
    expect(lookForMerchant('Loja da esquina', nothing).glyph).toBe('loop');
    expect(lookForMerchant('Loja da esquina', nothing, LOOK.store).glyph).toBe(
      'store',
    );
  });
});
