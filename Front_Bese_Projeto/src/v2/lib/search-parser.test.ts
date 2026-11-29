import { describe, it, expect } from 'vitest';
import { parseSearchQuery, type SearchCandidate, type Role } from './search-parser';

const ADMIN: Role = 'ADMIN';
const USER: Role = 'USER';

// ── np / nota ──
describe('parseSearchQuery — NP', () => {
  it('np 123/2025 → candidato NP', () => {
    const result = parseSearchQuery('np 123/2025', USER);
    expect(result).toEqual([{ type: 'np', numero: 123, ano: 2025 }]);
  });

  it('nota 123 2025 → candidato NP', () => {
    const result = parseSearchQuery('nota 123 2025', USER);
    expect(result).toEqual([{ type: 'np', numero: 123, ano: 2025 }]);
  });

  it('np 123-2025 → candidato NP', () => {
    const result = parseSearchQuery('np 123-2025', USER);
    expect(result).toEqual([{ type: 'np', numero: 123, ano: 2025 }]);
  });

  it('NP 123/2025 (maiúsculo) → candidato NP', () => {
    const result = parseSearchQuery('NP 123/2025', USER);
    expect(result).toEqual([{ type: 'np', numero: 123, ano: 2025 }]);
  });
});

// ── empenho ──
describe('parseSearchQuery — Empenho', () => {
  it('emp 45/2025 → candidato Empenho', () => {
    const result = parseSearchQuery('emp 45/2025', USER);
    expect(result).toEqual([{ type: 'empenho', numero: 45, ano: 2025 }]);
  });

  it('empenho 45-2025 → candidato Empenho', () => {
    const result = parseSearchQuery('empenho 45-2025', USER);
    expect(result).toEqual([{ type: 'empenho', numero: 45, ano: 2025 }]);
  });
});

// ── planejamento ──
describe('parseSearchQuery — Planejamento', () => {
  it('pf 10/2025 → candidato Planejamento', () => {
    const result = parseSearchQuery('pf 10/2025', USER);
    expect(result).toEqual([{ type: 'planejamento', numero: 10, ano: 2025 }]);
  });
});

// ── empresa (CNPJ) ──
describe('parseSearchQuery — Empresa (CNPJ)', () => {
  it('14 dígitos sem máscara → candidato Empresa', () => {
    const result = parseSearchQuery('11222333000145', USER);
    expect(result).toEqual([{ type: 'empresa', cnpj: '11222333000145' }]);
  });

  it('14 dígitos com máscara → candidato Empresa', () => {
    const result = parseSearchQuery('11.222.333/0001-45', USER);
    expect(result).toEqual([{ type: 'empresa', cnpj: '11222333000145' }]);
  });
});

// ── usuário (CPF) ──
describe('parseSearchQuery — Usuário (CPF)', () => {
  it('11 dígitos ADMIN → candidato Usuário', () => {
    const result = parseSearchQuery('11144477735', ADMIN);
    expect(result).toEqual([{ type: 'usuario', cpf: '11144477735' }]);
  });

  it('11 dígitos USER → sintaxe (não permitido)', () => {
    const result = parseSearchQuery('11144477735', USER);
    expect(result).toEqual([{
      type: 'sintaxe',
      mensagem: 'Busca por CPF só está disponível para ADMIN.',
    }]);
  });

  it('CPF com máscara ADMIN → candidato Usuário', () => {
    const result = parseSearchQuery('111.444.777-35', ADMIN);
    expect(result).toEqual([{ type: 'usuario', cpf: '11144477735' }]);
  });
});

// ── ambíguo (número/ano sem prefixo) ──
describe('parseSearchQuery — Ambiguidade', () => {
  it('123/2025 → candidato ambíguo (3 chamadas)', () => {
    const result = parseSearchQuery('123/2025', USER);
    expect(result).toEqual([{ type: 'ambiguo', numero: 123, ano: 2025 }]);
  });
});

// ── efd ──
describe('parseSearchQuery — EFD', () => {
  it('efd 1708 → candidato TaxRule', () => {
    const result = parseSearchQuery('efd 1708', USER);
    expect(result).toEqual([{ type: 'taxrule', codEfd: 1708 }]);
  });

  it('EFD 1708 (maiúsculo) → candidato TaxRule', () => {
    const result = parseSearchQuery('EFD 1708', USER);
    expect(result).toEqual([{ type: 'taxrule', codEfd: 1708 }]);
  });
});

// ── sem ano ──
describe('parseSearchQuery — Sem ano', () => {
  it('número sozinho → sintaxe pedindo ano', () => {
    const result = parseSearchQuery('123', USER);
    expect(result).toEqual([{
      type: 'sintaxe',
      mensagem: 'Informe o ano também (ex.: 123/2025).',
    }]);
  });

  it('string vazia → sintaxe', () => {
    const result = parseSearchQuery('', USER);
    expect(result).toEqual([{
      type: 'sintaxe',
      mensagem: 'Digite uma consulta para buscar.',
    }]);
  });
});

// ── qualquer outra coisa ──
describe('parseSearchQuery — Sintaxe', () => {
  it('consulta inválida → dica de sintaxe', () => {
    const result = parseSearchQuery('qualquer coisa', USER);
    expect(result[0].type).toBe('sintaxe');
    expect((result[0] as Extract<SearchCandidate, { type: 'sintaxe' }>).mensagem)
      .toContain('Exemplo');
  });
});

// ── precedência CNPJ antes de n/ano ──
describe('parseSearchQuery — Precedência', () => {
  it('14 dígitos vence sobre padrão número/ano', () => {
    // 11222333000145 tem 14 dígitos → empresa, não ambíguo
    const result = parseSearchQuery('11222333000145', USER);
    expect(result).toEqual([{ type: 'empresa', cnpj: '11222333000145' }]);
  });
});
