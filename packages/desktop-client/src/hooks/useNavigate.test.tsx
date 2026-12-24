import React from 'react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router';
import type { NavigateOptions, To } from 'react-router';

import { act, renderHook } from '@testing-library/react';

import { useNavigate } from './useNavigate';

/** Somewhere, with somewhere else behind it. */
function startAt(...entries: string[]) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={entries}>{children}</MemoryRouter>
  );
  const { result } = renderHook(
    () => ({
      navigate: useNavigate(),
      path: useLocation().pathname,
      how: useNavigationType(),
    }),
    { wrapper },
  );
  return {
    where: () => result.current,
    go: (to: To, options?: NavigateOptions) => {
      act(() => {
        void result.current.navigate(to, options);
      });
    },
  };
}

describe('useNavigate', () => {
  it('goes back when it is sent to where it came from', () => {
    const { where, go } = startAt('/home');

    go('/more');
    expect(where()).toMatchObject({ path: '/more', how: 'PUSH' });

    go('/home');
    expect(where()).toMatchObject({ path: '/home', how: 'POP' });
  });

  it('does not take the page it replaced for the one behind it', () => {
    // Opened on "Mais", whose way back is Início in its place: "Mais" is then
    // nowhere in the history, and going back would leave the application.
    const { where, go } = startAt('/elsewhere', '/more');

    go('/home', { replace: true });
    expect(where().path).toBe('/home');

    go('/more');
    expect(where()).toMatchObject({ path: '/more', how: 'PUSH' });
  });

  it('knows what is behind a page that took the place of another', () => {
    const { where, go } = startAt('/home');

    go('/spending');
    go('/cards', { replace: true });
    go('/home');
    expect(where()).toMatchObject({ path: '/home', how: 'POP' });
  });

  it('stays where it is when it is sent there', () => {
    const { where, go } = startAt('/elsewhere', '/home');

    go('/home');
    expect(where()).toMatchObject({ path: '/home', how: 'REPLACE' });
  });
});
