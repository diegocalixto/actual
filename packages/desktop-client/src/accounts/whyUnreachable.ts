import { isServerDownBehindProxy } from '@actual-app/core/shared/errors';
import type { TFunction } from 'i18next';

/**
 * Why the server that reads the banks does not answer, as far as one can tell,
 * and what to do about it. `meta` is what came with the failure.
 */
export function whyUnreachable(t: TFunction, meta?: unknown): string {
  if (isServerDownBehindProxy(meta)) {
    return t(
      'O computador está ligado, mas o servidor não respondeu. Abra o Docker nele e o app volta sozinho.',
    );
  }
  if (!navigator.onLine) {
    return t(
      'Este aparelho está sem internet. O que os bancos mandarem aparece quando ela voltar.',
    );
  }
  if (window.location.hostname.endsWith('.ts.net')) {
    return t(
      'O computador não respondeu. Ele está ligado? E o Tailscale, está ligado neste aparelho?',
    );
  }
  return t(
    'Sem contato com o servidor, que é quem lê os bancos. O computador está ligado, com o Docker aberto?',
  );
}
