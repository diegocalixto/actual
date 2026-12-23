/**
 * The name each reversible action is remembered by once the user takes it
 * back, so the autopilot does not simply do it again on the next import.
 */
export const undoKey = {
  link: (outflowId: string, inflowId: string) =>
    `link:${outflowId}:${inflowId}`,
  expect: (outflowId: string) => `expect:${outflowId}`,
  duplicate: (id: string) => `duplicate:${id}`,
  category: (id: string) => `category:${id}`,
  opening: (accountId: string) => `opening:${accountId}`,
  reminder: (id: string) => `reminder:${id}`,
};

/** The two entries of a link that was taken back, or nothing for another key. */
export function readUndoneLink(key: string): string[] {
  const [kind, outflowId, inflowId] = key.split(':');
  return kind === 'link' && outflowId && inflowId ? [outflowId, inflowId] : [];
}

/**
 * What a guess is remembered under: the place, so the next entry of it is
 * known to be a guess as well, or the entry alone when nothing names a place.
 */
export function guessKey(
  placeKey: string,
  transactionId: string,
  hasName: boolean,
): string {
  return hasName ? placeKey : `tx:${transactionId}`;
}
