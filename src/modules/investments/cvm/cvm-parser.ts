export interface CvmFiiSnapshot {
  cnpj: string;
  isin: string | null;
  tickerRoot: string | null;
  name: string;
  referenceDate: string;
  equityBrl: number | null;
  bookValuePerShareBrl: number | null;
  shareholders: number | null;
}

export function parseCsv(text: string): Array<Record<string, string>> {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.length > 0);
  if (lines.length === 0) return [];

  const headers = splitCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line);
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ?? '';
    });
    return row;
  });
}

export function latestFiiSnapshots(
  geralRows: Array<Record<string, string>>,
  complementoRows: Array<Record<string, string>>,
): CvmFiiSnapshot[] {
  const latestGeral = latestByCnpj(geralRows);
  const latestComplemento = latestByCnpj(complementoRows);
  const snapshots: CvmFiiSnapshot[] = [];

  for (const [cnpj, geral] of latestGeral) {
    const complemento = latestComplemento.get(cnpj);
    const isin = emptyToNull(geral.Codigo_ISIN);
    snapshots.push({
      cnpj,
      isin,
      tickerRoot: tickerRootFromIsin(isin),
      name: geral.Nome_Fundo_Classe || geral.Nome_Fundo || cnpj,
      referenceDate: geral.Data_Referencia,
      equityBrl: parseNumber(complemento?.Patrimonio_Liquido),
      bookValuePerShareBrl: parseNumber(complemento?.Valor_Patrimonial_Cotas),
      shareholders: parseInteger(
        complemento?.Total_Numero_Cotistas ?? complemento?.Numero_Cotistas,
      ),
    });
  }

  return snapshots;
}

export function findFiiSnapshot(
  snapshots: CvmFiiSnapshot[],
  ticker: string,
  name?: string | null,
): CvmFiiSnapshot | null {
  const root = ticker.replace(/\d+$/, '').toUpperCase();
  const byTicker = snapshots.find((item) => item.tickerRoot === root);
  if (byTicker) return byTicker;

  if (!name) return null;
  const normalized = normalizeName(name);
  return (
    snapshots.find((item) => normalizeName(item.name) === normalized) ?? null
  );
}

function latestByCnpj(
  rows: Array<Record<string, string>>,
): Map<string, Record<string, string>> {
  const latest = new Map<string, Record<string, string>>();

  for (const row of rows) {
    const cnpj = digits(row.CNPJ_Fundo_Classe || row.CNPJ_Fundo || '');
    if (!cnpj) continue;

    const current = latest.get(cnpj);
    if (!current || isNewer(row, current)) {
      latest.set(cnpj, row);
    }
  }

  return latest;
}

function isNewer(
  candidate: Record<string, string>,
  current: Record<string, string>,
): boolean {
  if (candidate.Data_Referencia !== current.Data_Referencia) {
    return candidate.Data_Referencia > current.Data_Referencia;
  }
  return Number(candidate.Versao || 0) >= Number(current.Versao || 0);
}

function tickerRootFromIsin(isin: string | null): string | null {
  if (!isin || isin.length < 6 || !isin.startsWith('BR')) return null;
  return isin.slice(2, 6).toUpperCase();
}

function splitCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }
    if (char === ';' && !quoted) {
      values.push(current);
      current = '';
      continue;
    }
    current += char;
  }

  values.push(current);
  return values;
}

function parseNumber(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}

function parseInteger(value: string | undefined): number | null {
  const parsed = parseNumber(value);
  return parsed === null ? null : Math.trunc(parsed);
}

function digits(value: string): string {
  return value.replace(/\D/g, '');
}

function emptyToNull(value: string | undefined): string | null {
  return value && value.trim() ? value.trim() : null;
}

function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
