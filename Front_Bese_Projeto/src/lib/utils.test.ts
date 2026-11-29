import { describe, it, expect } from 'vitest';
import {
  parseBRCurrency,
  formatDate,
  toApiDate,
  toInputDate,
  maskCpf,
  formatCNPJ,
  applyDateMask,
} from './utils';

// ── parseBRCurrency ───────────────────────────────────────────────────────────

describe('parseBRCurrency', () => {
  it('converte "1.500,30" → 1500.30 (formato BR com milhar e decimal)', () => {
    expect(parseBRCurrency('1.500,30')).toBe(1500.30);
  });

  it('converte "1500,30" → 1500.30 (sem ponto de milhar)', () => {
    expect(parseBRCurrency('1500,30')).toBe(1500.30);
  });

  it('converte "1500.30" → 1500.30 (ponto decimal, formato EN)', () => {
    expect(parseBRCurrency('1500.30')).toBe(1500.30);
  });

  it('converte "1500" → 1500 (valor inteiro)', () => {
    expect(parseBRCurrency('1500')).toBe(1500);
  });

  it('converte "R$ 1.500,30" → 1500.30 (com símbolo monetário)', () => {
    expect(parseBRCurrency('R$ 1.500,30')).toBe(1500.30);
  });

  it('converte "R$1500,30" → 1500.30 (símbolo sem espaço)', () => {
    expect(parseBRCurrency('R$1500,30')).toBe(1500.30);
  });

  it('QUIRK: "1.500" (sem vírgula) → 1.5 (ponto tratado como decimal)', () => {
    expect(parseBRCurrency('1.500')).toBe(1.5);
  });

  it('string vazia → NaN', () => {
    expect(parseBRCurrency('')).toBeNaN();
  });

  it('apenas espaços → NaN', () => {
    expect(parseBRCurrency('   ')).toBeNaN();
  });

  it('valor com zeros à esquerda "0,50" → 0.5', () => {
    expect(parseBRCurrency('0,50')).toBe(0.5);
  });

  it('valor grande "1.234.567,89" → 1234567.89', () => {
    expect(parseBRCurrency('1.234.567,89')).toBe(1234567.89);
  });
});

// ── formatDate ────────────────────────────────────────────────────────────────

describe('formatDate', () => {
  it('converte "2025-01-15" → "15/01/2025"', () => {
    expect(formatDate('2025-01-15')).toBe('15/01/2025');
  });

  it('string vazia → string vazia', () => {
    expect(formatDate('')).toBe('');
  });

  it('string inválida (sem traços) → retorna inalterada', () => {
    expect(formatDate('15/01/2025')).toBe('15/01/2025');
  });

  it('null/undefined → string vazia', () => {
    expect(formatDate(null as unknown as string)).toBe('');
    expect(formatDate(undefined as unknown as string)).toBe('');
  });
});

// ── toApiDate ─────────────────────────────────────────────────────────────────

describe('toApiDate', () => {
  it('converte "15/01/2025" → "2025-01-15"', () => {
    expect(toApiDate('15/01/2025')).toBe('2025-01-15');
  });

  it('já no formato "2025-01-15" → retorna inalterado', () => {
    expect(toApiDate('2025-01-15')).toBe('2025-01-15');
  });

  it('string vazia → string vazia', () => {
    expect(toApiDate('')).toBe('');
  });

  it('com mês/dia de um dígito → padLeft com zero', () => {
    expect(toApiDate('5/1/2025')).toBe('2025-01-05');
  });
});

// ── toInputDate ───────────────────────────────────────────────────────────────

describe('toInputDate', () => {
  it('converte "15/01/2025" → "2025-01-15"', () => {
    expect(toInputDate('15/01/2025')).toBe('2025-01-15');
  });

  it('já no formato "2025-01-15" (sem barras) → retorna inalterado', () => {
    expect(toInputDate('2025-01-15')).toBe('2025-01-15');
  });

  it('string vazia → string vazia', () => {
    expect(toInputDate('')).toBe('');
  });
});

// ── maskCpf ───────────────────────────────────────────────────────────────────

describe('maskCpf', () => {
  it('mascara "11144477735" → "***.***.***-35"', () => {
    expect(maskCpf('11144477735')).toBe('***.***.***-35');
  });

  it('mascara CPF com formatação "111.444.777-35" → "***.***.***-35"', () => {
    expect(maskCpf('111.444.777-35')).toBe('***.***.***-35');
  });

  it('null → string vazia', () => {
    expect(maskCpf(null)).toBe('');
  });

  it('undefined → string vazia', () => {
    expect(maskCpf(undefined)).toBe('');
  });

  it('CPF com número errado de dígitos → "***"', () => {
    expect(maskCpf('123')).toBe('***');
    expect(maskCpf('1114447773555')).toBe('***');
  });
});

// ── formatCNPJ ────────────────────────────────────────────────────────────────

describe('formatCNPJ', () => {
  it('formata "11222333000145" → "11.222.333/0001-45"', () => {
    expect(formatCNPJ('11222333000145')).toBe('11.222.333/0001-45');
  });

  it('formata número 11222333000145 → "11.222.333/0001-45"', () => {
    expect(formatCNPJ(11222333000145)).toBe('11.222.333/0001-45');
  });

  it('string inválida (≠14 dígitos) → retorna inalterada', () => {
    expect(formatCNPJ('123')).toBe('123');
    expect(formatCNPJ('1122233300014')).toBe('1122233300014');
  });

  it('string vazia → string vazia', () => {
    expect(formatCNPJ('')).toBe('');
  });
});

// ── applyDateMask ─────────────────────────────────────────────────────────────

describe('applyDateMask', () => {
  it('formata "15012025" → "15/01/2025"', () => {
    expect(applyDateMask('15012025')).toBe('15/01/2025');
  });

  it('formata "1501" → "15/01"', () => {
    expect(applyDateMask('1501')).toBe('15/01');
  });

  it('formata "15" → "15"', () => {
    expect(applyDateMask('15')).toBe('15');
  });

  it('ignora não-dígitos "15-01-2025" → "15/01/2025"', () => {
    expect(applyDateMask('15-01-2025')).toBe('15/01/2025');
  });

  it('string vazia → string vazia', () => {
    expect(applyDateMask('')).toBe('');
  });

  it('limita a 8 dígitos', () => {
    expect(applyDateMask('1501202599')).toBe('15/01/2025');
  });
});
