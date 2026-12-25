import { listen } from '@actual-app/core/platform/client/connection';

import type { AppStore } from '#redux/store';
import { getUserData } from '#users/usersSlice';

import { setAppState, sync } from './appSlice';

/** A server that has said nothing for this long is not there to answer. */
export const PATIENCE_MS = 10_000;

/** Between two calls to a server that is away, with the app on the screen. */
export const CALL_AGAIN_MS = 15_000;

/**
 * Knows whether the server is there, and keeps calling while it is not.
 *
 * It runs on a computer that is sometimes off. That is no error: the app works
 * without it, keeps what is written, and hands it over when it is back. So
 * nobody is told, and nobody has to come and press anything: a mark says the
 * figures are the last ones that arrived, and goes away by itself.
 */
export function watchServer(store: AppStore): () => void {
  let silence: ReturnType<typeof setTimeout> | undefined;
  let nextCall: ReturnType<typeof setTimeout> | undefined;

  function setAway(isServerAway: boolean) {
    if (store.getState().app.isServerAway !== isServerAway) {
      store.dispatch(setAppState({ isServerAway }));
    }
  }

  function callAgain() {
    // Off the screen it can wait: coming back to it syncs (see `App`).
    if (
      store.getState().app.isServerAway &&
      document.visibilityState === 'visible'
    ) {
      void store.dispatch(sync());
    }
  }

  const unlisten = listen('sync-event', event => {
    if (event.type === 'applied') {
      // Something was written here; that says nothing about the server.
      return;
    }

    clearTimeout(silence);
    clearTimeout(nextCall);

    if (event.type === 'start') {
      silence = setTimeout(() => setAway(true), PATIENCE_MS);
    } else if (event.type === 'error' && event.subtype === 'network') {
      setAway(true);
      nextCall = setTimeout(callAgain, CALL_AGAIN_MS);
    } else {
      // Whatever it said, it was there to say it.
      setAway(false);
      if (event.type === 'success' && store.getState().user.data?.offline) {
        // The app opened without it; what only it knows can be asked now.
        void store.dispatch(getUserData());
      }
    }
  });
  window.addEventListener('online', callAgain);

  return () => {
    unlisten();
    window.removeEventListener('online', callAgain);
    clearTimeout(silence);
    clearTimeout(nextCall);
  };
}
