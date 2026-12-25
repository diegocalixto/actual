import { configureStore } from '@reduxjs/toolkit';

import type { AppStore } from '#redux/store';

type SyncEvent = { type: string; subtype?: string };

const server = vi.hoisted(() => ({
  say: (_event: { type: string; subtype?: string }): void => undefined,
  asked: [] as string[],
}));

vi.mock('@actual-app/core/platform/client/connection', () => ({
  listen: (_name: string, listener: (event: SyncEvent) => void) => {
    server.say = listener;
    return () => {
      server.say = () => undefined;
    };
  },
  send: async (name: string) => {
    server.asked.push(name);
    return {};
  },
}));

// The test setup has loaded both already, with the real connection.
vi.resetModules();
const { reducer } = await import('./appSlice');
const { CALL_AGAIN_MS, PATIENCE_MS, watchServer } =
  await import('./watchServer');

const NOT_THERE: SyncEvent = { type: 'error', subtype: 'network' };

let close: () => void;

function openApp({ isOffline = false } = {}) {
  // The one slice it reads, and a file open for `sync` to have what to send.
  const store = configureStore({
    reducer: {
      app: reducer,
      prefs: () => ({ local: { id: 'file' }, global: {}, synced: {} }),
      user: () => ({ data: { offline: isOffline } }),
    },
  }) as unknown as AppStore;
  close = watchServer(store);
  return { isAway: () => store.getState().app.isServerAway };
}

function show(visibility: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibility);
}

describe('watchServer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    server.asked = [];
    show('visible');
  });

  afterEach(() => {
    close();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('knows the server is away, and that it is back', () => {
    const { isAway } = openApp();
    expect(isAway()).toBe(false);

    server.say(NOT_THERE);
    expect(isAway()).toBe(true);

    // Neither of these comes from the server.
    server.say({ type: 'applied' });
    server.say({ type: 'start' });
    expect(isAway()).toBe(true);

    server.say({ type: 'success' });
    expect(isAway()).toBe(false);
  });

  it('counts an error as an answer', () => {
    const { isAway } = openApp();
    server.say(NOT_THERE);
    server.say({ type: 'error', subtype: 'file-has-reset' });
    expect(isAway()).toBe(false);
  });

  it('does not wait for a computer that is asleep', () => {
    const { isAway } = openApp();
    server.say({ type: 'start' });

    vi.advanceTimersByTime(PATIENCE_MS - 1);
    expect(isAway()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(isAway()).toBe(true);
  });

  it('calls again by itself until the server is back', () => {
    openApp();
    server.say(NOT_THERE);
    vi.advanceTimersByTime(CALL_AGAIN_MS);
    expect(server.asked).toEqual(['sync']);

    server.say(NOT_THERE);
    vi.advanceTimersByTime(CALL_AGAIN_MS);
    expect(server.asked).toEqual(['sync', 'sync']);

    server.say({ type: 'success' });
    vi.advanceTimersByTime(CALL_AGAIN_MS * 4);
    expect(server.asked).toEqual(['sync', 'sync']);
  });

  it('calls at once when the device is connected again', () => {
    openApp();
    window.dispatchEvent(new Event('online'));
    expect(server.asked).toEqual([]);

    server.say(NOT_THERE);
    window.dispatchEvent(new Event('online'));
    expect(server.asked).toEqual(['sync']);
  });

  it('asks who is signed in once the server the app opened without is back', () => {
    openApp({ isOffline: true });
    server.say(NOT_THERE);
    expect(server.asked).toEqual([]);

    server.say({ type: 'success' });
    expect(server.asked).toEqual(['subscribe-get-user']);
  });

  it('leaves the server alone while the app is off the screen, or closed', () => {
    openApp();
    show('hidden');
    server.say(NOT_THERE);
    vi.advanceTimersByTime(CALL_AGAIN_MS * 4);
    expect(server.asked).toEqual([]);

    show('visible');
    server.say(NOT_THERE);
    close();
    vi.advanceTimersByTime(CALL_AGAIN_MS * 4);
    window.dispatchEvent(new Event('online'));
    expect(server.asked).toEqual([]);
  });
});
