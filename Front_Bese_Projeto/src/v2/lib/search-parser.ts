/**
 * parseSearchQuery — gramática da busca global da v2 (§7.3).
 *
 * Função pura, 100% testada. Recebe a consulta do usuário e o role,
 * retorna uma lista de candidatos a serem resolvidos pelas funções da API.
 *
 * Regras:
 * - Precedência: CNPJ (14 dígitos) antes de n/ano.
 * - Ano é obrigatório para chaves naturais. Sem ano → dica de sintaxe.
 * - 11 dígitos (CPF) só para ADMIN.
 */

export type SearchCandidate =
  | { type: 'np'; numero: number; ano: number }
  | { type: 'empenho'; numero: number; ano: number }
  | { type: 'planejamento'; numero: number; ano: number }
  | { type: 'empresa'; cnpj: string }
  | { type: 'usuario'; cpf: string } // só ADMIN
  | { type: 'taxrule'; codEfd: number }
  | { type: 'ambiguo'; numero: number; ano: number }
  | { type: 'sintaxe'; mensagem: string };

export type Role = 'ADMIN' | 'USER';

const DIGITOS = /\d/g;

/** Extrai apenas dígitos de uma string. */
function apenasDigitos(s: string): string {
  return s.match(DIGITOS)?.join('') ?? '';
}

/**
 * Analisa uma consulta de busca e retorna os candidatos.
 * Nunca faz chamadas de rede — é uma função pura.
 */
export function parseSearchQuery(q: string, role: Role): SearchCandidate[] {
  const trimmed = q.trim();
  if (!trimmed) return [{ type: 'sintaxe', mensagem: 'Digite uma consulta para buscar.' }];

  const lower = trimmed.toLowerCase();

  // ── efd <código> ──
  const mEfd = lower.match(/^efd\s+(\d{1,10})$/i);
  if (mEfd) {
    return [{ type: 'taxrule', codEfd: parseInt(mEfd[1], 10) }];
  }

  // ── <prefixo> <número>/<ano> ──
  // np 123/2025, nota 123 2025, np 123-2025
  const mNp = lower.match(/^(np|nota)\s+(\d{1,6})[\s\-/](\d{4})$/i);
  if (mNp) {
    return [{ type: 'np', numero: parseInt(mNp[2], 10), ano: parseInt(mNp[3], 10) }];
  }

  // emp 45/2025, empenho 45-2025
  const mEmp = lower.match(/^(emp|empenho)\s+(\d{1,6})[\s\-/](\d{4})$/i);
  if (mEmp) {
    return [{ type: 'empenho', numero: parseInt(mEmp[2], 10), ano: parseInt(mEmp[3], 10) }];
  }

  // pf 10/2025
  const mPf = lower.match(/^pf\s+(\d{1,6})[\s\-/](\d{4})$/i);
  if (mPf) {
    return [{ type: 'planejamento', numero: parseInt(mPf[1], 10), ano: parseInt(mPf[2], 10) }];
  }

  // ── 14 dígitos (CNPJ) ──
  const digitosCnpj = apenasDigitos(trimmed);
  if (digitosCnpj.length === 14) {
    return [{ type: 'empresa', cnpj: digitosCnpj }];
  }

  // ── 11 dígitos (CPF) — somente ADMIN ──
  const digitosCpf = apenasDigitos(trimmed);
  if (digitosCpf.length === 11) {
    if (role !== 'ADMIN') {
      return [{ type: 'sintaxe', mensagem: 'Busca por CPF só está disponível para ADMIN.' }];
    }
    return [{ type: 'usuario', cpf: digitosCpf }];
  }

  // ── número/ano sem prefixo (ambíguo) ──
  const mAmbiguo = trimmed.match(/^(\d{1,6})[\s\-/](\d{4})$/);
  if (mAmbiguo) {
    return [
      { type: 'ambiguo', numero: parseInt(mAmbiguo[1], 10), ano: parseInt(mAmbiguo[2], 10) },
    ];
  }

  // ── número sozinho (sem ano) ──
  const mNumeroSoinho = trimmed.match(/^\d{1,6}$/);
  if (mNumeroSoinho) {
    return [{
      type: 'sintaxe',
      mensagem: 'Informe o ano também (ex.: 123/2025).',
    }];
  }

  // ── Qualquer outra coisa ──
  return [{
    type: 'sintaxe',
    mensagem: 'Exemplo de uso: NP 123/2025, Empenho 45/2025, PF 10/2025, CNPJ (14 dígitos) ou EFD 1708.',
  }];
}
