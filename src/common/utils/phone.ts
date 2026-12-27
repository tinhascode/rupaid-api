export function normalizePhone(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return null;

  const local =
    digits.startsWith('55') && (digits.length === 12 || digits.length === 13)
      ? digits.slice(2)
      : digits;

  if (local.length !== 10 && local.length !== 11) return null;
  if (local.startsWith('0')) return null;

  return `55${local}`;
}

export function isValidPhone(value: string): boolean {
  return normalizePhone(value) !== null;
}
