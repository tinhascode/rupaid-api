import { describe, expect, it } from 'vitest';
import { isValidCpf, normalizeCpf } from './cpf.js';

describe('CPF', () => {
  it('accepts a valid CPF with or without punctuation', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('52998224725')).toBe(true);
    expect(normalizeCpf('529.982.247-25')).toBe('52998224725');
  });

  it('rejects invalid length, repeated digits and wrong check digits', () => {
    expect(isValidCpf('123')).toBe(false);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCpf('529.982.247-24')).toBe(false);
  });
});
