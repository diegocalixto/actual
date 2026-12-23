/** Pages that are only read: leaving one of them leaves nothing half-done. */
const READING_PAGES: ReadonlySet<string> = new Set([
  '/home',
  '/spending',
  '/accounts',
  '/subscriptions',
  '/reports',
  '/review',
  '/more',
]);

/** Held by every open page of the app, so that each can count the others. */
const OPEN_PAGE = 'open-page';
void navigator.locks?.request(
  OPEN_PAGE,
  { mode: 'shared' },
  () => new Promise(() => undefined),
);

async function isOnlyPage(): Promise<boolean> {
  if (!navigator.locks) {
    return false;
  }
  const { held = [] } = await navigator.locks.query();
  const pages = held.filter(({ name }) => name === OPEN_PAGE);
  return new Set(pages.map(({ clientId }) => clientId)).size === 1;
}

function isWriting(): boolean {
  return Boolean(
    document.activeElement?.matches('input, textarea, [contenteditable=true]'),
  );
}

/**
 * Takes a new version of the app while nobody is looking.
 *
 * A new version waits for the page to reload, and a prompt for that reload has
 * only one sensible answer. So the app reloads by itself once it is off the
 * screen, from a page where nothing can be half-written; what is still waiting
 * by the next launch is taken then (see `App`).
 *
 * The reload reaches every page of the app, whatever is being done on it. With
 * another one open this returns false, and the caller asks instead.
 */
export async function updateWhenAway(
  applyUpdate: () => Promise<void>,
  hasOpenDialog: () => boolean,
): Promise<boolean> {
  if (!(await isOnlyPage())) {
    return false;
  }

  document.addEventListener('visibilitychange', async () => {
    if (
      document.visibilityState === 'hidden' &&
      READING_PAGES.has(window.location.pathname) &&
      !isWriting() &&
      !hasOpenDialog() &&
      (await isOnlyPage())
    ) {
      await applyUpdate();
    }
  });
  return true;
}
