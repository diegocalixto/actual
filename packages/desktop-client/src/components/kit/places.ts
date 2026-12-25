/**
 * The screens a person opens the app for, and the colour of each.
 *
 * The colour is the way in and the place at once: the button on Início and the
 * top of the screen it opens are painted the same, so where one is never needs
 * reading. White is written on all of them, small type included.
 */
export type PlaceId =
  | 'spending'
  | 'cards'
  | 'accounts'
  | 'subscriptions'
  | 'entries'
  | 'reports'
  | 'more';

type PlaceColors = {
  /** Where the ramp starts: the bar on a phone, the corner of a button. */
  top: string;
  /** Where it ends. */
  bottom: string;
};

export const PLACE_COLORS: Record<PlaceId, PlaceColors> = {
  spending: { top: '#7a4bee', bottom: '#5a30c2' },
  cards: { top: '#c93a7c', bottom: '#94265a' },
  accounts: { top: '#2c70d8', bottom: '#1c4fa3' },
  subscriptions: { top: '#12806a', bottom: '#0b5e4b' },
  entries: { top: '#a8620e', bottom: '#7e4807' },
  reports: { top: '#5468a0', bottom: '#38466e' },
  more: { top: '#4a566e', bottom: '#323c50' },
};

/** Halfway down the ramp: what shows through a drawing on the button. */
export function placeInk(id: PlaceId): string {
  const { top, bottom } = PLACE_COLORS[id];
  return `color-mix(in srgb, ${top}, ${bottom})`;
}

export function placeGround(id: PlaceId, angle = 155): string {
  const { top, bottom } = PLACE_COLORS[id];
  return `linear-gradient(${angle}deg, ${top}, ${bottom})`;
}
