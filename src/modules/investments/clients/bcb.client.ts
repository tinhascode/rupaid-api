import { Injectable } from '@nestjs/common';
import { fetchJson } from './http.js';

export interface BcbPoint {
  date: string;
  value: number;
}

interface SgsRow {
  data: string;
  valor: string;
}

interface PtaxResponse {
  value?: Array<{
    cotacaoCompra: number;
    cotacaoVenda: number;
    dataHoraCotacao: string;
  }>;
}

const SERIES = {
  selic: 432,
  ipcaMonth: 433,
  ipca12m: 13522,
} as const;

@Injectable()
export class BcbClient {
  async getMacroSeries(): Promise<{
    selic: BcbPoint[];
    ipcaMonth: BcbPoint[];
    ipca12m: BcbPoint[];
    usdBrl: BcbPoint[];
  }> {
    const [selic, ipcaMonth, ipca12m, usdBrl] = await Promise.all([
      this.lastSgs(SERIES.selic, 12),
      this.lastSgs(SERIES.ipcaMonth, 12),
      this.lastSgs(SERIES.ipca12m, 12),
      this.lastPtax(10),
    ]);

    return { selic, ipcaMonth, ipca12m, usdBrl };
  }

  private async lastSgs(series: number, count: number): Promise<BcbPoint[]> {
    const rows = await fetchJson<SgsRow[]>(
      `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${series}/dados/ultimos/${count}?formato=json`,
    );
    return rows
      .map((row) => ({
        date: brDateToIso(row.data),
        value: Number(row.valor.replace(',', '.')),
      }))
      .filter((row) => Number.isFinite(row.value));
  }

  private async lastPtax(days: number): Promise<BcbPoint[]> {
    const end = new Date();
    const start = new Date(end);
    start.setUTCDate(end.getUTCDate() - days);
    const params = new URLSearchParams({
      '@dataInicial': `'${toPtaxDate(start)}'`,
      '@dataFinalCotacao': `'${toPtaxDate(end)}'`,
      $format: 'json',
    });
    const payload = await fetchJson<PtaxResponse>(
      `https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?${params}`,
    );

    return (payload.value ?? []).map((row) => ({
      date: row.dataHoraCotacao.slice(0, 10),
      value: row.cotacaoVenda,
    }));
  }
}

function brDateToIso(value: string): string {
  const [day, month, year] = value.split('/');
  return `${year}-${month}-${day}`;
}

function toPtaxDate(date: Date): string {
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${month}-${day}-${date.getUTCFullYear()}`;
}
