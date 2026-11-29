import { describe, it, expect } from 'vitest';
import { normTaxType, getCalc, buildGroups } from './darf';
import type {
  PaymentNoteVinculacaoDto,
  PaymentNoteItemDto,
  TaxDto,
  TaxCalculatedItem,
  EmpresaDto,
} from '../../types';

// ── Helpers de montagem de dados ──────────────────────────────────────────────

function empresa(cnpj: string, nome = 'Empresa'): EmpresaDto {
  return { id: 1, cnpj, nome, razaoSocial: nome } as EmpresaDto;
}

function makeCalc(taxType: string, amount: number): TaxCalculatedItem {
  return { taxType, rate: 0, amount } as TaxCalculatedItem;
}

function np(
  numeroNp: number,
  id: number | undefined,
  value: number,
  empresa: EmpresaDto,
  vinculation?: string,
  items: PaymentNoteItemDto[] = []
): PaymentNoteVinculacaoDto {
  return {
    id,
    numeroNp,
    dataLiquidacao: '01/01/2025',
    docOrigin: 'DOC',
    status: 'PAGA',
    empresa,
    value,
    vinculation: (vinculation ?? '') as unknown as number,
    items,
  } as unknown as PaymentNoteVinculacaoDto;
}

function item(
  id: number | undefined,
  value: number,
  tax: TaxDto | null,
  empresaBeneficiaria: EmpresaDto | null = null,
  taxes: TaxDto[] | null = null
): PaymentNoteItemDto {
  return {
    id,
    description: 'Item',
    value,
    tax,
    taxes,
    empresaBeneficiaria,
  } as PaymentNoteItemDto;
}

function tax(
  tipo: string,
  codEfd: number | null,
  codigoReceita: number | null,
  calculatedItems: TaxCalculatedItem[] = []
): TaxDto {
  return { tipo, codEfd, codigoReceita, calculatedItems } as TaxDto;
}

// ── normTaxType ───────────────────────────────────────────────────────────────

describe('normTaxType', () => {
  it('normaliza CLSS/CSSL/CSL para CSLL', () => {
    expect(normTaxType('CLSS')).toBe('CSLL');
    expect(normTaxType('CSSL')).toBe('CSLL');
    expect(normTaxType('CSL')).toBe('CSLL');
  });

  it('remove /, _, espaço e hífen e converte para uppercase', () => {
    expect(normTaxType('PIS_PASEP')).toBe('PISPASEP');
    expect(normTaxType('PIS/PASEP')).toBe('PISPASEP');
    expect(normTaxType('PIS PASEP')).toBe('PISPASEP');
    expect(normTaxType('pis-pasep')).toBe('PISPASEP');
  });

  it('mantém tipos já normalizados', () => {
    expect(normTaxType('IR')).toBe('IR');
    expect(normTaxType('COFINS')).toBe('COFINS');
  });
});

// ── getCalc ───────────────────────────────────────────────────────────────────

describe('getCalc', () => {
  it('retorna o valor do match exato', () => {
    const calcs = [makeCalc('IR', 100), makeCalc('CSLL', 50)];
    expect(getCalc(calcs, 'IR')).toBe(100);
    expect(getCalc(calcs, 'CSLL')).toBe(50);
  });

  it('faz match normalizado como fallback (PIS_PASEP vs PIS/PASEP)', () => {
    const calcs = [makeCalc('PIS_PASEP', 30)];
    expect(getCalc(calcs, 'PIS/PASEP')).toBe(30);
    expect(getCalc(calcs, 'PIS PASEP')).toBe(30);
  });

  it('retorna 0 quando não encontra nenhum match', () => {
    const calcs = [makeCalc('IR', 100)];
    expect(getCalc(calcs, 'COFINS')).toBe(0);
  });
});

// ── buildGroups ───────────────────────────────────────────────────────────────

describe('buildGroups', () => {
  it('deduplica NPs por id (mesma NP aparece duas vezes)', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const npA = np(100, 1, 1000, emp, undefined, [item(1, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)]))]);
    const npADuplicada = np(100, 1, 1000, emp, 'vinc-2', []);

    const result = buildGroups([npA, npADuplicada]);

    expect(result.length).toBe(1);
    expect(result[0].qtdNps).toBe(1);
    expect(result[0].empresas[0].rows.length).toBe(1);
    // Vinculações devem ser juntadas
    expect(String(result[0].empresas[0].rows[0].np.vinculation)).toContain(' / ');
  });

  it('deduplica itens pelo id (mesmo item aparece duas vezes)', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const it = item(1, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)]));
    const npA = np(100, 1, 1000, emp, undefined, [it, it]);

    const result = buildGroups([npA]);

    expect(result[0].empresas[0].rows[0].item.value).toBe(100); // não duplicado
  });

  it('escolhe grupo NAO_OPTANTE quando existem múltiplos grupos', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const it = item(
      1,
      100,
      tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)]),
      null,
      [
        tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)]),
        tax('OPTANTE', 2, 2, [makeCalc('IR', 999)]),
      ]
    );
    const npA = np(100, 1, 1000, emp, undefined, [it]);

    const result = buildGroups([npA]);

    // Deve usar o grupo NAO_OPTANTE (IR=10), não o OPTANTE (IR=999)
    expect(result[0].empresas[0].totalIr).toBe(10);
  });

  it('usa o primeiro grupo quando não há NAO_OPTANTE', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const it = item(
      1,
      100,
      tax('OPTANTE', 2, 2, [makeCalc('IR', 999)]),
      null,
      [tax('OPTANTE', 2, 2, [makeCalc('IR', 999)])]
    );
    const npA = np(100, 1, 1000, emp, undefined, [it]);

    const result = buildGroups([npA]);

    expect(result[0].empresas[0].totalIr).toBe(999);
  });

  it('agrupa por codigoReceita', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const npA = np(100, 1, 1000, emp, undefined, [
      item(1, 500, tax('NAO_OPTANTE', 1, 10, [makeCalc('IR', 10)])),
      item(2, 500, tax('NAO_OPTANTE', 1, 20, [makeCalc('IR', 20)])),
    ]);

    const result = buildGroups([npA]);

    expect(result.length).toBe(2);
    expect(result[0].codigoReceita).toBe(10);
    expect(result[1].codigoReceita).toBe(20);
  });

  it('usa o beneficiário do item quando informado', () => {
    const empNp = empresa('11144477735', 'Empresa NP');
    const empBen = empresa('22233344455', 'Empresa Beneficiaria');
    const npA = np(100, 1, 1000, empNp, undefined, [
      item(1, 500, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)]), empBen),
    ]);

    const result = buildGroups([npA]);

    expect(result[0].empresas[0].cnpj).toBe('22233344455');
    expect(result[0].empresas[0].nome).toBe('Empresa Beneficiaria');
  });

  it('herda a empresa da NP quando beneficiário não é informado', () => {
    const empNp = empresa('11144477735', 'Empresa NP');
    const npA = np(100, 1, 1000, empNp, undefined, [
      item(1, 500, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)]), null),
    ]);

    const result = buildGroups([npA]);

    expect(result[0].empresas[0].cnpj).toBe('11144477735');
    expect(result[0].empresas[0].nome).toBe('Empresa NP');
  });

  it('normaliza PIS_PASEP/PIS/PASEP para o mesmo tipo de imposto', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const npA = np(100, 1, 1000, emp, undefined, [
      item(1, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('PIS_PASEP', 30)])),
      item(2, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('PIS/PASEP', 20)])),
    ]);

    const result = buildGroups([npA]);

    // Ambas as entradas de PIS devem ser somadas no totalPis
    expect(result[0].empresas[0].totalPis).toBe(50);
  });

  it('normaliza CLSS/CSSL/CSL para CSLL', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const npA = np(100, 1, 1000, emp, undefined, [
      item(1, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('CLSS', 30)])),
      item(2, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('CSSL', 20)])),
    ]);

    const result = buildGroups([npA]);

    expect(result[0].empresas[0].totalCsll).toBe(50);
  });

  it('conta valor bruto apenas uma vez por NP', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const npA = np(100, 1, 1000, emp, undefined, [
      item(1, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)])),
      item(2, 200, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 20)])),
    ]);

    const result = buildGroups([npA]);

    // O valor bruto da NP (1000) deve ser contado apenas uma vez
    expect(result[0].empresas[0].totalBruto).toBe(1000);
  });

  it('calcula qtdNps como quantidade de NPs únicas no grupo', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const npA = np(100, 1, 1000, emp, undefined, [
      item(1, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)])),
    ]);
    const npB = np(200, 2, 2000, emp, undefined, [
      item(2, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 20)])),
    ]);

    const result = buildGroups([npA, npB]);

    expect(result[0].qtdNps).toBe(2);
  });

  it('calcula Ret. Agr. = CSLL + COFINS + PIS', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const npA = np(100, 1, 1000, emp, undefined, [
      item(1, 100, tax('NAO_OPTANTE', 1, 1, [
        makeCalc('CSLL', 10),
        makeCalc('COFINS', 20),
        makeCalc('PIS_PASEP', 30),
      ])),
    ]);

    const result = buildGroups([npA]);

    expect(result[0].empresas[0].totalRetAgr).toBe(60);
  });

  it('total de impostos = IR + CSLL + COFINS + PIS (DARF não entra na soma)', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const npA = np(100, 1, 1000, emp, undefined, [
      item(1, 100, tax('NAO_OPTANTE', 1, 1, [
        makeCalc('IR', 100),
        makeCalc('CSLL', 50),
        makeCalc('COFINS', 30),
        makeCalc('PIS_PASEP', 20),
        makeCalc('DARF', 999), // não deve entrar na soma
      ])),
    ]);

    const result = buildGroups([npA]);

    expect(result[0].totalImpostos).toBe(200); // 100+50+30+20
  });

  it('junta vinculations de NPs duplicadas com " / "', () => {
    const emp = empresa('11144477735', 'Empresa A');
    const npA = np(100, 1, 1000, emp, 'vinc-a', [
      item(1, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)])),
    ]);
    const npADuplicada = np(100, 1, 1000, emp, 'vinc-b', []);

    const result = buildGroups([npA, npADuplicada]);

    expect(result.length).toBe(1);
    expect(String(result[0].empresas[0].rows[0].np.vinculation)).toBe('vinc-a / vinc-b');
  });

  it('agrupa múltiplas empresas sob o mesmo código de receita', () => {
    const empA = empresa('11144477735', 'Empresa A');
    const empB = empresa('22233344455', 'Empresa B');
    const npA = np(100, 1, 1000, empA, undefined, [
      item(1, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 10)])),
    ]);
    const npB = np(200, 2, 2000, empB, undefined, [
      item(2, 100, tax('NAO_OPTANTE', 1, 1, [makeCalc('IR', 20)])),
    ]);

    const result = buildGroups([npA, npB]);

    expect(result.length).toBe(1);
    expect(result[0].empresas.length).toBe(2);
  });

  it('retorna array vazio quando não há resultados', () => {
    const result = buildGroups([]);
    expect(result).toEqual([]);
  });
});
