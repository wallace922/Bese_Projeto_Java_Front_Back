import { logger } from '../../lib/logger';
import type { EmpresaDto, PaymentNoteVinculacaoDto, PaymentNoteItemDto, TaxCalculatedItem, TaxDto } from '../../types';

// ── Tipos de agrupamento ───────────────────────────────────────────────────────

export interface NpRow {
  np: PaymentNoteVinculacaoDto;
  item: PaymentNoteItemDto;
  calc: TaxCalculatedItem[];
  /** Empresa real que é o beneficiário do imposto retido neste item */
  empresaBeneficiaria: EmpresaDto;
}

export interface EmpresaGroup {
  /** CNPJ do beneficiário do imposto (pode ser diferente do CNPJ da NP) */
  cnpj: string;
  nome: string;
  rows: NpRow[];
  totalBruto: number;
  totalBaseCalculo: number;
  totalIr: number;
  totalCsll: number;
  totalCofins: number;
  totalPis: number;
  totalDarf: number;
  totalRetAgr: number;
}

export interface CodigoGroup {
  codigoReceita: number | null;
  empresas: EmpresaGroup[];
  totalBruto: number;
  totalBaseCalculo: number;
  totalImpostos: number;
  qtdNps: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Normaliza o taxType para comparação: uppercase, remove /, _, espaço e hífen. */
export function normTaxType(s: string): string {
  const val = s.toUpperCase().replace(/[\/\-_\s]/g, '');
  if (val === 'CLSS' || val === 'CSSL' || val === 'CSL') return 'CSLL';
  return val;
}

/**
 * Busca o valor de um imposto pelo taxType.
 * Tenta match exato primeiro; cai em match normalizado como fallback
 * para tolerar variações do backend (PIS_PASEP vs PIS/PASEP vs PIS PASEP).
 */
export function getCalc(calc: TaxCalculatedItem[], type: string): number {
  const exact = calc.find(c => c.taxType === type);
  if (exact) return exact.amount;
  const norm = normTaxType(type);
  const fuzzy = calc.find(c => normTaxType(c.taxType) === norm);
  if (fuzzy) {
    logger.warn(`[DARF] taxType fuzzy match: buscado="${type}", encontrado="${fuzzy.taxType}"`);
  }
  return fuzzy?.amount ?? 0;
}

export function buildGroups(results: PaymentNoteVinculacaoDto[]): CodigoGroup[] {
  // ── 1. Deduplicar NPs por numeroNp ──
  // Uma NP pode vir duplicada no results se estiver associada a múltiplos empenhos.
  // Como os impostos incidem apenas sobre a NP, processamos cada numeroNp apenas uma vez,
  // juntando os IDs de vinculação para exibição, se houver.
  const uniqueNpsMap = new Map<number, PaymentNoteVinculacaoDto>();
  for (const np of results) {
    const npKey = np.id ?? Number(np.numeroNp);
    if (!uniqueNpsMap.has(npKey)) {
      uniqueNpsMap.set(npKey, { ...np });
    } else {
      const existing = uniqueNpsMap.get(npKey)!;
      // Junta os vinculations como string para exibir todos (gambiarra segura para exibição visual)
      const exVinc = String(existing.vinculation);
      const newVinc = String(np.vinculation);
      if (!exVinc.includes(newVinc)) {
        existing.vinculation = (exVinc + ' / ' + newVinc) as any;
      }
    }
  }
  const uniqueResults = Array.from(uniqueNpsMap.values());

  // Chave: codigoReceita (não agrupa mais por codEfd)
  const codigoMap = new Map<string, {
    codigoReceita: number | null;
    empresaMap: Map<string, { nome: string; rows: NpRow[] }>;
  }>();

  for (const np of uniqueResults) {
    const allItems = np.items ?? [];
    
    // Deduplica itens pelo ID para evitar duplicações causadas por joins no backend (produto cartesiano do Hibernate)
    const seenItemIds = new Set<number>();
    const uniqueItems: PaymentNoteItemDto[] = [];
    for (const it of allItems) {
      if (it.id !== undefined) {
        if (seenItemIds.has(it.id)) continue;
        seenItemIds.add(it.id);
      }
      uniqueItems.push(it);
    }

    // Extrai pares (item, taxGroup) para processar cada grupo de imposto de cada item
    interface ItemTaxPair {
      item: PaymentNoteItemDto;
      tax: TaxDto;
    }

    const pairs: ItemTaxPair[] = [];
    for (const item of uniqueItems) {
      const groups = (item.taxes && item.taxes.length > 0) ? item.taxes : (item.tax ? [item.tax] : []);
      const naoOptanteGroups = groups.filter(g => g.tipo === 'NAO_OPTANTE');
      const targetGroups = naoOptanteGroups.length > 0 ? naoOptanteGroups : groups.slice(0, 1);
      for (const g of targetGroups) {
        pairs.push({ item, tax: g });
      }
    }

    // Agrupa os pares da mesma NP por codigoReceita
    const pairsByReceita = new Map<number | null, ItemTaxPair[]>();
    for (const pair of pairs) {
      const codRec = pair.tax.codigoReceita ?? null;
      if (!pairsByReceita.has(codRec)) {
        pairsByReceita.set(codRec, []);
      }
      pairsByReceita.get(codRec)!.push(pair);
    }

    // Para cada codigoReceita, cria uma única linha consolidando os itens/grupos
    for (const [codRec, pairsInReceita] of pairsByReceita) {
      const key = String(codRec ?? 'SEM');
      if (!codigoMap.has(key)) {
        codigoMap.set(key, {
          codigoReceita: codRec,
          empresaMap: new Map(),
        });
      }
      const grupo = codigoMap.get(key)!;

      // Usa a empresa beneficiária do item quando disponível (nova feature);
      // caso contrário, herda a empresa da própria NP (comportamento original).
      const primPair = pairsInReceita[0];
      const empresaReal: EmpresaDto = primPair.item.empresaBeneficiaria ?? np.empresa;
      const cnpj = empresaReal.cnpj;

      if (!grupo.empresaMap.has(cnpj)) {
        grupo.empresaMap.set(cnpj, { nome: empresaReal.nome, rows: [] });
      }

      // Consolida o valor dos itens desse código de receita
      const mergedValue = pairsInReceita.reduce((sum, p) => sum + p.item.value, 0);

      // Consolida os impostos calculados
      const calcMap = new Map<string, TaxCalculatedItem>();
      for (const p of pairsInReceita) {
        const calcs = p.tax.calculatedItems ?? [];
        for (const c of calcs) {
          const norm = normTaxType(c.taxType);
          if (!calcMap.has(norm)) {
            calcMap.set(norm, { taxType: c.taxType, rate: c.rate, amount: 0 });
          }
          calcMap.get(norm)!.amount += c.amount;
        }
      }
      const mergedCalc = Array.from(calcMap.values());

      // Combina as descrições
      const descriptions = pairsInReceita
        .map(p => p.tax.taxRuleDescription)
        .filter((desc): desc is string => typeof desc === 'string' && desc.trim().length > 0);
      const uniqueDescriptions = Array.from(new Set(descriptions));
      const mergedDesc = uniqueDescriptions.join(' | ') || null;

      const mergedItem: PaymentNoteItemDto = {
        value: mergedValue,
        tax: {
          tipo: primPair.tax.tipo ?? 'NAO_OPTANTE',
          codEfd: primPair.tax.codEfd ?? null,
          codigoReceita: codRec ?? undefined,
          taxRuleDescription: mergedDesc,
          calculatedItems: mergedCalc,
        },
        // Propaga o beneficiário real para que a tabela possa exibi-lo
        empresaBeneficiaria: primPair.item.empresaBeneficiaria ?? null,
      };

      grupo.empresaMap.get(cnpj)!.rows.push({ np, item: mergedItem, calc: mergedCalc, empresaBeneficiaria: empresaReal });
    }
  }

  const result: CodigoGroup[] = [];
  for (const [, cod] of codigoMap) {
    const empresas: EmpresaGroup[] = [];
    let codTotalBruto = 0;
    let codTotalBaseCalculo = 0;
    let codTotalImpostos = 0;
    let codNps = 0;

    for (const [cnpj, emp] of cod.empresaMap) {
      let totalBruto = 0, totalBaseCalculo = 0, totalIr = 0, totalCsll = 0, totalCofins = 0, totalPis = 0, totalDarf = 0;
      const seenNps = new Set<number>();
      
      for (const row of emp.rows) {
        // Soma Val. Bruto (np.value) apenas UMA vez por NP no grupo
        const npKey = row.np.id ?? Number(row.np.numeroNp);
        if (!seenNps.has(npKey)) {
          totalBruto += row.np.value;
          seenNps.add(npKey);
        }
        
        totalBaseCalculo += row.item.value;
        totalIr     += getCalc(row.calc, 'IR');
        totalCsll   += getCalc(row.calc, 'CSLL');
        totalCofins += getCalc(row.calc, 'COFINS');
        totalPis    += getCalc(row.calc, 'PIS_PASEP');
        totalDarf   += getCalc(row.calc, 'DARF');
      }
      const totalRetAgr = totalCsll + totalCofins + totalPis;
      empresas.push({ cnpj, nome: emp.nome, rows: emp.rows, totalBruto, totalBaseCalculo, totalIr, totalCsll, totalCofins, totalPis, totalDarf, totalRetAgr });
      codTotalBruto += totalBruto;
      codTotalBaseCalculo += totalBaseCalculo;
      codTotalImpostos += totalIr + totalCsll + totalCofins + totalPis;
      codNps += seenNps.size; // Qnt. = quantidade de NPs únicas no grupo
    }

    result.push({
      codigoReceita: cod.codigoReceita,
      empresas,
      totalBruto: codTotalBruto,
      totalBaseCalculo: codTotalBaseCalculo,
      totalImpostos: codTotalImpostos,
      qtdNps: codNps,
    });
  }

  return result;
}
