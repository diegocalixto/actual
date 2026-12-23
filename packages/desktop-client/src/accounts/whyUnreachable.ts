import type { TFunction } from 'i18next';

/** Why the server that reads the banks does not answer, as far as one can tell. */
export function whyUnreachable(t: TFunction): string {
  return navigator.onLine
    ? t(
        'Sem contato com o servidor, que é quem lê os bancos. O computador está ligado, com o Docker aberto?',
      )
    : t(
        'Este aparelho está sem internet. O que os bancos mandarem aparece quando ela voltar.',
      );
}
