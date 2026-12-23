import { whyUnreachable } from './whyUnreachable';

describe('whyUnreachable', () => {
  const asWritten = ((key: string) => key) as Parameters<
    typeof whyUnreachable
  >[0];

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('blames the computer only when this device is connected', () => {
    const isConnected = vi.spyOn(navigator, 'onLine', 'get');

    isConnected.mockReturnValue(true);
    expect(whyUnreachable(asWritten)).toContain('O computador está ligado');

    isConnected.mockReturnValue(false);
    expect(whyUnreachable(asWritten)).toContain('Este aparelho está sem');
  });
});
