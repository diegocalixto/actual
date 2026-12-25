import { describe, expect, it } from 'vitest';

import { isNameless, readMerchant } from './merchants';

describe('nome do lugar', () => {
  it.each([
    // One place, three spellings.
    ['EC *SHELLBOXCAMPINASBRA', 'Shell Box'],
    ['Ec *Shellbox', 'Shell Box'],
    ['RUNPOD.IOAUSTINUSA', 'RunPod'],
    ['Runpod.Io', 'RunPod'],
    // The city and the country come off the end.
    ['CANTINA DA PRACASAO PAULOBRA', 'Cantina da Praça'],
    ['PTY*CASA AMARELARio de JaneirBRA', 'Casa Amarela'],
    ['GOLSao PauloBRA', 'GOL'],
    // What the statement glues in front and behind.
    ['PAY Mercadinho 20/09', 'Mercadinho'],
    ['PIX TRANSF Fulana 16/07', 'Fulana'],
    ['Pag Boleto Escola Girassol LTDA', 'Escola Girassol'],
    ['12345678Oficina Dois Irmaos', 'Oficina Dois Irmaos'],
    ['LOJA MODELO S.A.', 'Loja Modelo'],
    ['LOJA MODELO 0123', 'Loja Modelo'],
    // People keep their own name, without the shouting.
    ['MARIA DA SILVA E SOUZA', 'Maria da Silva e Souza'],
    ['Joana Dos Santos', 'Joana dos Santos'],
    // What the bank says about itself is one line each.
    ['IOF INTERNACIONAL - RUNPOD.IOAUSTINUSA', 'IOF'],
    ['IOF de compra internacional', 'IOF'],
    ['Rendimentos REND PAGO APLIC AUT MAIS', 'Rendimento da conta'],
    ['Juros de dívida encerrada', 'Juros e multa'],
    ['Estorno de juros da dívida encerrada', 'Juros e multa'],
  ])('%s → %s', (printed, name) => {
    expect(readMerchant(printed).name).toBe(name);
  });

  it('dá a mesma chave a grafias do mesmo lugar', () => {
    expect(readMerchant('PADARIA CENTRALNITEROIBRA').key).toBe(
      readMerchant('Padaria Central').key,
    );
  });

  it('não confunde a assinatura com o uso avulso da mesma empresa', () => {
    expect(readMerchant('IFD*IFOOD CLUB').name).toBe('iFood Club');
    expect(readMerchant('IFD*LANCHES DO ZEOSASCOBRA').name).toBe('iFood');
    expect(readMerchant('Anthropic* Claude Sub').name).toBe('Claude');
    expect(readMerchant('ANTHROPIC API').name).toBe('Anthropic');
  });

  it('sabe quando o banco não nomeou ninguém', () => {
    for (const printed of ['Null', 'Pix recebido', 'PIX', '']) {
      expect(isNameless(readMerchant(printed).key)).toBe(true);
    }
    expect(isNameless(readMerchant('KFC').key)).toBe(false);
  });
});
