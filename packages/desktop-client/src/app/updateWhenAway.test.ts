type Held = { name: string; clientId: string };

let held: Held[];
let visibility: DocumentVisibilityState;

/** Leaves the app, or comes back to it. */
async function turn(state: DocumentVisibilityState) {
  visibility = state;
  document.dispatchEvent(new Event('visibilitychange'));
  // Counting the pages is asynchronous.
  await new Promise(resolve => setTimeout(resolve));
}

async function start({ hasOpenDialog = false } = {}) {
  vi.resetModules();
  const { updateWhenAway } = await import('./updateWhenAway');
  const apply = vi.fn(async () => undefined);
  const isTaken = await updateWhenAway(apply, () => hasOpenDialog);
  return { apply, isTaken };
}

describe('updateWhenAway', () => {
  beforeEach(() => {
    held = [];
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(
      () => visibility,
    );
    vi.stubGlobal('navigator', {
      locks: {
        request: (name: string) => {
          held.push({ name, clientId: 'this' });
        },
        query: async () => ({ held }),
      },
    });
    window.history.pushState({}, '', '/home');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it('waits for the app to leave the screen', async () => {
    const { apply, isTaken } = await start();
    expect(isTaken).toBe(true);
    expect(apply).not.toHaveBeenCalled();

    await turn('hidden');
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('leaves a form alone, and tries again on the next way out', async () => {
    window.history.pushState({}, '', '/transactions/new');
    const { apply } = await start();
    await turn('hidden');
    expect(apply).not.toHaveBeenCalled();

    await turn('visible');
    window.history.pushState({}, '', '/accounts');
    await turn('hidden');
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('leaves alone a name being typed on a page', async () => {
    const field = document.createElement('input');
    document.body.append(field);
    field.focus();
    const { apply } = await start();
    await turn('hidden');
    expect(apply).not.toHaveBeenCalled();
  });

  it('leaves an open dialog alone', async () => {
    const { apply } = await start({ hasOpenDialog: true });
    await turn('hidden');
    expect(apply).not.toHaveBeenCalled();
  });

  it('has the caller ask when the app is open twice', async () => {
    held.push({ name: 'open-page', clientId: 'other' });
    const { apply, isTaken } = await start();
    expect(isTaken).toBe(false);
    await turn('hidden');
    expect(apply).not.toHaveBeenCalled();
  });

  it('does not reload a second page opened since', async () => {
    const { apply } = await start();
    held.push({ name: 'open-page', clientId: 'other' });
    await turn('hidden');
    expect(apply).not.toHaveBeenCalled();
  });
});
