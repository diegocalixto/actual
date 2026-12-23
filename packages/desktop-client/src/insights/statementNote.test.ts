import { readStatementNote } from './statementNote';

const read = (notes: string | null, ...names: Array<string | null>) =>
  readStatementNote({ notes, names, isImported: true });

describe('readStatementNote', () => {
  it('drops the bank saying the name again', () => {
    expect(
      read('Pix enviado MARIA DA SILVA', 'Maria da Silva').text,
    ).toBeNull();
    expect(read('Pagamento de Pix QR Code PADARIA', 'Padaria').text).toBeNull();
    expect(read('Zé Delivery', 'Zé Delivery').text).toBeNull();
    expect(
      read(
        'Chess.com 800-555-0100PALO ALTOUSA',
        'Chess.com',
        'Chess.com 800-555-0100PALO ALTOUSA',
      ).text,
    ).toBeNull();
  });

  it('drops what a machine wrote', () => {
    expect(read('Fatura_2026.txt · final 1234', 'Mercado').text).toBeNull();
    expect(read('Transferência Recebida|FULANO', null).text).toBeNull();
    expect(read('Rendimentos JUROS', 'Rendimento da conta').text).toBeNull();
  });

  it('keeps what a person wrote', () => {
    expect(read('almoço com o João', 'Bar do Zé').text).toBe(
      'almoço com o João',
    );
    expect(read('Pix enviado FULANO #viagem', 'Fulano').text).toBe(
      'Pix enviado FULANO #viagem',
    );
    expect(
      readStatementNote({
        notes: 'Compra do mês',
        names: ['Mercado'],
        isImported: false,
      }).text,
    ).toBe('Compra do mês');
  });

  it('keeps the numbers of an installment', () => {
    expect(read('Loja Azul 2/5', 'Loja Azul')).toEqual({
      text: null,
      installment: { number: 2, total: 5 },
    });
    expect(read(null, 'Loja')).toEqual({ text: null, installment: null });
  });
});
