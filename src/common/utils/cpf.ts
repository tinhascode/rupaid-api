const CPF_DIGITS = /^\d{11}$/;

export function normalizeCpf(value: string): string {
  return value.replace(/\D/g, '');
}

function checkDigit(digits: string, factor: number): number {
  let sum = 0;
  for (const digit of digits) {
    sum += Number(digit) * factor;
    factor -= 1;
  }
  const rest = (sum * 10) % 11;
  return rest === 10 ? 0 : rest;
}

export function isValidCpf(value: string): boolean {
  const cpf = normalizeCpf(value);
  if (!CPF_DIGITS.test(cpf)) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  const first = checkDigit(cpf.slice(0, 9), 10);
  const second = checkDigit(cpf.slice(0, 10), 11);
  return first === Number(cpf[9]) && second === Number(cpf[10]);
}
