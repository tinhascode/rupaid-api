import { describe, expect, it } from 'vitest';
import { findFiiSnapshot, latestFiiSnapshots, parseCsv } from './cvm-parser.js';

describe('CVM FII parser', () => {
  it('keeps the latest version of each fund and matches by ticker root', () => {
    const geral = parseCsv(
      [
        'CNPJ_Fundo_Classe;Data_Referencia;Versao;Nome_Fundo_Classe;Codigo_ISIN',
        '12.345.678/0001-90;2026-10-01;1;Fundo Antigo;BRMXRFCTF008',
        '12.345.678/0001-90;2026-11-01;1;Maxi Renda;BRMXRFCTF008',
        '12.345.678/0001-90;2026-11-01;2;Maxi Renda;BRMXRFCTF008',
      ].join('\n'),
    );
    const complemento = parseCsv(
      [
        'CNPJ_Fundo_Classe;Data_Referencia;Versao;Patrimonio_Liquido;Valor_Patrimonial_Cotas;Total_Numero_Cotistas',
        '12.345.678/0001-90;2026-11-01;2;1500000.50;98.4;1200',
      ].join('\n'),
    );

    const snapshots = latestFiiSnapshots(geral, complemento);
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0]).toMatchObject({
      name: 'Maxi Renda',
      tickerRoot: 'MXRF',
      equityBrl: 1_500_000.5,
      bookValuePerShareBrl: 98.4,
      shareholders: 1200,
    });
    expect(findFiiSnapshot(snapshots, 'MXRF11')?.cnpj).toBe('12345678000190');
  });
});
