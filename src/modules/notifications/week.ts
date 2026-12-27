export function todayIso(timeZone = 'America/Sao_Paulo'): string {
  return new Date().toLocaleDateString('en-CA', { timeZone });
}

export function addDaysIso(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  const y = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  const d = String(next.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function weekdayUtc(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function currentWeekRange(today = todayIso()): { start: string; end: string } {
  const weekday = weekdayUtc(today);
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  const start = addDaysIso(today, mondayOffset);
  return { start, end: addDaysIso(start, 6) };
}

export function monthFromIsoDate(date: string): string {
  return date.slice(0, 7);
}

const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export function lastDayOfMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const last = new Date(Date.UTC(year, monthNumber, 0));
  return `${year}-${String(monthNumber).padStart(2, '0')}-${String(last.getUTCDate()).padStart(2, '0')}`;
}

export function currentMonthRange(today = todayIso()): {
  start: string;
  end: string;
  month: string;
} {
  const month = monthFromIsoDate(today);
  return { start: `${month}-01`, end: lastDayOfMonth(month), month };
}

export function isLastDayOfMonth(date: string): boolean {
  return date === lastDayOfMonth(monthFromIsoDate(date));
}

export function monthLabelPt(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return `${MONTH_NAMES[monthNumber - 1]} de ${year}`;
}

export function formatPercent(value: number): string {
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
}

export function monthsInRange(start: string, end: string): string[] {
  const months: string[] = [];
  let cursor = monthFromIsoDate(start);
  const last = monthFromIsoDate(end);

  while (cursor <= last) {
    months.push(cursor);
    const [year, month] = cursor.split('-').map(Number);
    const next = new Date(Date.UTC(year, month, 1));
    cursor = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  return months;
}

export function formatBrlFromCents(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatDayMonth(date: string): string {
  return `${date.slice(8)}/${date.slice(5, 7)}`;
}

export function isBirthdayOn(birthDate: string | null, date: string): boolean {
  return Boolean(birthDate && birthDate.slice(5) === date.slice(5));
}

export function birthdayFallsInRange(
  birthDate: string | null,
  start: string,
  end: string,
): boolean {
  if (!birthDate) return false;
  let cursor = start;
  while (cursor <= end) {
    if (isBirthdayOn(birthDate, cursor)) return true;
    cursor = addDaysIso(cursor, 1);
  }
  return false;
}
