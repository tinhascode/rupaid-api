import { Injectable, Logger } from '@nestjs/common';
import { unzipSync } from 'fflate';
import { fetchBuffer } from './http.js';
import {
  latestFiiSnapshots,
  parseCsv,
  type CvmFiiSnapshot,
} from '../cvm/cvm-parser.js';

@Injectable()
export class CvmClient {
  private readonly logger = new Logger(CvmClient.name);

  async loadLatestFiiSnapshots(): Promise<CvmFiiSnapshot[]> {
    const year = new Date().getUTCFullYear();
    try {
      return await this.loadYear(year);
    } catch (error) {
      this.logger.warn(
        'CVM current-year FII file unavailable, trying previous year',
        {
          year,
          error: error instanceof Error ? error.message : 'unknown',
        },
      );
      return this.loadYear(year - 1);
    }
  }

  private async loadYear(year: number): Promise<CvmFiiSnapshot[]> {
    const zip = await fetchBuffer(
      `https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_${year}.zip`,
    );
    const files = unzipSync(new Uint8Array(zip));
    const geral = decodeCsv(files, `inf_mensal_fii_geral_${year}.csv`);
    const complemento = decodeCsv(
      files,
      `inf_mensal_fii_complemento_${year}.csv`,
    );
    return latestFiiSnapshots(parseCsv(geral), parseCsv(complemento));
  }
}

function decodeCsv(files: Record<string, Uint8Array>, name: string): string {
  const content = files[name];
  if (!content) {
    throw new Error(`CVM zip is missing ${name}`);
  }
  return new TextDecoder('latin1').decode(content);
}
