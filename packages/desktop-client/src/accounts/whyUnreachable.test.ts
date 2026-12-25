import { SERVER_DOWN_BEHIND_PROXY } from '@actual-app/core/shared/errors';

import { whyUnreachable } from './whyUnreachable';

describe('whyUnreachable', () => {
  const asWritten = ((key: string) => key) as Parameters<
    typeof whyUnreachable
  >[0];

  function openAt(hostname: string) {
    vi.stubGlobal('location', { ...window.location, hostname });
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('blames the computer only when this device is connected', () => {
    const isConnected = vi.spyOn(navigator, 'onLine', 'get');

    isConnected.mockReturnValue(true);
    expect(whyUnreachable(asWritten)).toContain('O computador está ligado');

    isConnected.mockReturnValue(false);
    expect(whyUnreachable(asWritten)).toContain('Este aparelho está sem');
  });

  it('asks for the one thing missing when the computer answered', () => {
    expect(whyUnreachable(asWritten, SERVER_DOWN_BEHIND_PROXY)).toContain(
      'Abra o Docker nele',
    );
  });

  it('mentions Tailscale only to whoever comes through it', () => {
    openAt('computador.exemplo.ts.net');
    expect(whyUnreachable(asWritten)).toContain('Tailscale');

    openAt('localhost');
    expect(whyUnreachable(asWritten)).not.toContain('Tailscale');
  });
});
