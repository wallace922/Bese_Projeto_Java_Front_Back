import { describe, it, expect } from 'vitest';
import {
  itemToEditState,
  editStateToItem,
  applyPreviewToItems,
  DEFAULT_TAX_GROUP,
  type ItemEditState,
  type TaxGroupState,
} from './npItemEditor';
import type { PaymentNoteItemDto, TaxDto, TaxCalculatedItem } from '../../types';

// ── Helpers ───────────────────────────────────────────────────────────────────

function tax(
  tipo: string = 'OPTANTE',
  codEfd: number | null = null,
  codigoReceita: number | null = null,
  calculatedItems: TaxCalculatedItem[] = [],
  manualAdjustment: boolean = false
): TaxDto {
  return { tipo, codEfd, codigoReceita, calculatedItems, manualAdjustment } as TaxDto;
}

function makeItem(
  id: number | undefined = undefined,
  value: number = 100,
  taxDto: TaxDto | null = null,
  taxes: TaxDto[] | null = null,
  empresaBeneficiaria: { cnpj: string; nome: string } | null = null
): PaymentNoteItemDto {
  return {
    id,
    description: 'Item teste',
    value,
    tax: taxDto,
    taxes,
    empresaBeneficiaria: empresaBeneficiaria
      ? { cnpj: empresaBeneficiaria.cnpj, nome: empresaBeneficiaria.nome, razaoSocial: empresaBeneficiaria.nome }
      : null,
  } as PaymentNoteItemDto;
}

function editState(
  id?: number,
  value: string = '100',
  taxGroups: TaxGroupState[] = [{ ...DEFAULT_TAX_GROUP }],
  beneficiarioCnpj: string = '',
  beneficiaria: { cnpj: string; nome: string } | null = null
): ItemEditState {
  return {
    id,
    description: 'Item teste',
    value,
    taxGroups,
    beneficiarioCnpj,
    beneficiaria: beneficiaria
      ? { cnpj: beneficiaria.cnpj, nome: beneficiaria.nome, razaoSocial: beneficiaria.nome }
      : null,
  } as ItemEditState;
}

// ── itemToEditState ───────────────────────────────────────────────────────────

describe('itemToEditState', () => {
  it('converte item com tax legado (singular) para taxGroups', () => {
    const item = makeItem(1, 250, tax('NAO_OPTANTE', 1708, 1, []));
    const state = itemToEditState(item);

    expect(state.id).toBe(1);
    expect(state.value).toBe('250');
    expect(state.taxGroups.length).toBe(1);
    expect(state.taxGroups[0].taxTipo).toBe('NAO_OPTANTE');
    expect(state.taxGroups[0].codEfd).toBe('1708');
    expect(state.taxGroups[0].codigoReceita).toBe(1);
  });

  it('converte item com taxes (lista) para taxGroups', () => {
    const item = makeItem(
      2,
      500,
      null,
      [tax('NAO_OPTANTE', 1708, 1, []), tax('NAO_OPTANTE', 1709, 2, [])]
    );
    const state = itemToEditState(item);

    expect(state.taxGroups.length).toBe(2);
    expect(state.taxGroups[0].codEfd).toBe('1708');
    expect(state.taxGroups[1].codEfd).toBe('1709');
  });

  'item sem tax nem taxes → um grupo padrão';

  it('item sem tax nem taxes → um grupo padrão', () => {
    const item = makeItem(3, 100, null, []);
    const state = itemToEditState(item);

    expect(state.taxGroups.length).toBe(1);
    expect(state.taxGroups[0]).toMatchObject(DEFAULT_TAX_GROUP);
  });

  it('preserva empresa beneficiária', () => {
    const item = makeItem(4, 100, tax('OPTANTE'), null, { cnpj: '11222333000145', nome: 'Beneficiária' });
    const state = itemToEditState(item);

    expect(state.beneficiarioCnpj).toBe('11222333000145');
    expect(state.beneficiaria?.nome).toBe('Beneficiária');
  });

  it('id undefined não aparece no estado', () => {
    const item = makeItem(undefined, 100, tax('OPTANTE'));
    const state = itemToEditState(item);

    expect(state.id).toBeUndefined();
  });
});

// ── editStateToItem ───────────────────────────────────────────────────────────

describe('editStateToItem', () => {
  it('converte estado simples (OPTANTE) para item', () => {
    const state = editState(1, '250');
    const item = editStateToItem(state);

    expect(item.id).toBe(1);
    expect(item.value).toBe(250);
    expect(item.description).toBe('Item teste');
    expect(item.tax?.tipo).toBe('OPTANTE');
    expect(item.tax?.codEfd).toBeNull();
    expect(item.tax?.codigoReceita).toBeUndefined();
    expect(item.taxes).toHaveLength(1);
  });

  it('codEfd só é enviado quando taxTipo === NAO_OPTANTE', () => {
    const state = editState(
      2,
      '100',
      [{ ...DEFAULT_TAX_GROUP, taxTipo: 'NAO_OPTANTE', codEfd: '1708', codigoReceita: 1 }]
    );
    const item = editStateToItem(state);

    expect(item.taxes![0].codEfd).toBe(1708);

    const stateOptante = editState(
      3,
      '100',
      [{ ...DEFAULT_TAX_GROUP, taxTipo: 'OPTANTE', codEfd: '1708', codigoReceita: 1 }]
    );
    const itemOptante = editStateToItem(stateOptante);

    expect(itemOptante.taxes![0].codEfd).toBeNull();
  });

  it('codigoReceita é omitido quando nulo', () => {
    const state = editState(
      4,
      '100',
      [{ ...DEFAULT_TAX_GROUP, taxTipo: 'NAO_OPTANTE', codEfd: '1708', codigoReceita: null }]
    );
    const item = editStateToItem(state);

    expect(item.taxes![0].codigoReceita).toBeUndefined();
    expect(item.tax?.codigoReceita).toBeUndefined();
  });

  it('calculatedItems só está presente em ajuste manual', () => {
    const calc = [{ taxType: 'IR', rate: 0, amount: 10 }];

    // Automático: calculatedItems não deve aparecer
    const stateAuto = editState(
      5,
      '100',
      [{ ...DEFAULT_TAX_GROUP, taxTipo: 'NAO_OPTANTE', codEfd: '1708', codigoReceita: 1, backendItems: calc }]
    );
    const itemAuto = editStateToItem(stateAuto);
    expect(itemAuto.taxes![0].calculatedItems).toBeUndefined();

    // Manual: calculatedItems deve aparecer
    const stateManual = editState(
      6,
      '100',
      [{
        ...DEFAULT_TAX_GROUP,
        taxTipo: 'NAO_OPTANTE',
        codEfd: '1708',
        codigoReceita: 1,
        isManualAdjustment: true,
        manualItems: calc,
      }]
    );
    const itemManual = editStateToItem(stateManual);
    expect(itemManual.taxes![0].calculatedItems).toEqual(calc);
    expect(itemManual.taxes![0].manualAdjustment).toBe(true);
  });

  it('valor monetário é convertido via parseBRCurrency', () => {
    const state = editState(7, '1.500,30');
    const item = editStateToItem(state);

    expect(item.value).toBe(1500.30);
  });

  it('empresa beneficiária é preservada', () => {
    const state = editState(
      8,
      '100',
      [{ ...DEFAULT_TAX_GROUP }],
      '11222333000145',
      { cnpj: '11222333000145', nome: 'Beneficiária' }
    );
    const item = editStateToItem(state);

    expect(item.empresaBeneficiaria?.cnpj).toBe('11222333000145');
    expect(item.empresaBeneficiaria?.nome).toBe('Beneficiária');
  });
});

// ── Round-trip (ida e volta) ──────────────────────────────────────────────────

describe('round-trip itemToEditState → editStateToItem', () => {
  it('grupo automático perde calculatedItems na ida e volta (backend recalcula)', () => {
    const original = makeItem(
      1,
      100,
      tax('NAO_OPTANTE', 1708, 1, [{ taxType: 'IR', rate: 0, amount: 10 }])
    );
    const state = itemToEditState(original);
    const roundTrip = editStateToItem(state);

    // O grupo automático não deve ter calculatedItems no payload (backend recalcula)
    expect(roundTrip.taxes![0].calculatedItems).toBeUndefined();
  });

  it('grupo manual preserva calculatedItems na ida e volta', () => {
    const original = makeItem(
      2,
      100,
      tax('NAO_OPTANTE', 1708, 1, [{ taxType: 'IR', rate: 0, amount: 10 }], true)
    );
    const state = itemToEditState(original);
    // Força modo manual
    state.taxGroups[0].isManualAdjustment = true;
    state.taxGroups[0].manualItems = [{ taxType: 'IR', rate: 0, amount: 10 }];
    const roundTrip = editStateToItem(state);

    expect(roundTrip.taxes![0].manualAdjustment).toBe(true);
    expect(roundTrip.taxes![0].calculatedItems).toEqual([{ taxType: 'IR', rate: 0, amount: 10 }]);
  });

  it('item com taxes (lista) é convertido corretamente', () => {
    const original = makeItem(
      3,
      200,
      null,
      [tax('NAO_OPTANTE', 1708, 1, []), tax('NAO_OPTANTE', 1709, 2, [])]
    );
    const state = itemToEditState(original);
    expect(state.taxGroups.length).toBe(2);

    const roundTrip = editStateToItem(state);
    expect(roundTrip.taxes!).toHaveLength(2);
    expect(roundTrip.taxes![0].codEfd).toBe(1708);
    expect(roundTrip.taxes![1].codEfd).toBe(1709);
  });
});

// ── applyPreviewToItems ───────────────────────────────────────────────────────

describe('applyPreviewToItems', () => {
  it('retorna a mesma referência quando não há prévia', () => {
    const current = [editState(1, '100')];
    const result = applyPreviewToItems(current, undefined);
    expect(result).toBe(current);
  });

  it('retorna a mesma referência quando prévia está vazia', () => {
    const current = [editState(1, '100')];
    const result = applyPreviewToItems(current, []);
    expect(result).toBe(current);
  });

  it('grupo automático atualiza backendItems e manualItems com a prévia', () => {
    const current = [
      editState(
        1,
        '100',
        [{ ...DEFAULT_TAX_GROUP, taxTipo: 'NAO_OPTANTE', codEfd: '1708', codigoReceita: 1 }]
      ),
    ];

    const preview = [
      makeItem(1, 100, tax('NAO_OPTANTE', 1708, 1, [{ taxType: 'IR', rate: 0, amount: 15 }])),
    ];

    const result = applyPreviewToItems(current, preview);

    expect(result[0].taxGroups[0].backendItems).toEqual([
      { taxType: 'IR', rate: 0, amount: 15 },
    ]);
    expect(result[0].taxGroups[0].manualItems).toEqual([
      { taxType: 'IR', rate: 0, amount: 15 },
    ]);
    expect(result[0].taxGroups[0].isManualAdjustment).toBe(false);
  });

  it('grupo manual preserva baseline backendItems e confirma manualItems', () => {
    const backendCalc = [{ taxType: 'IR', rate: 0, amount: 10 }];
    const manualCalc = [{ taxType: 'IR', rate: 0, amount: 20 }];

    const current = [
      editState(
        1,
        '100',
        [{
          ...DEFAULT_TAX_GROUP,
          taxTipo: 'NAO_OPTANTE',
          codEfd: '1708',
          codigoReceita: 1,
          isManualAdjustment: true,
          backendItems: backendCalc,
          manualItems: manualCalc,
        }]
      ),
    ];

    const preview = [
      makeItem(1, 100, tax('NAO_OPTANTE', 1708, 1, [{ taxType: 'IR', rate: 0, amount: 99 }])),
    ];

    const result = applyPreviewToItems(current, preview);

    // Grupo manual: backendItems preservado (baseline), manualItems atualizado com prévia
    expect(result[0].taxGroups[0].backendItems).toEqual(backendCalc);
    expect(result[0].taxGroups[0].manualItems).toEqual([
      { taxType: 'IR', rate: 0, amount: 99 },
    ]);
    expect(result[0].taxGroups[0].isManualAdjustment).toBe(true);
  });

  it('pareia itens por índice', () => {
    const current = [
      editState(1, '100'),
      editState(2, '200'),
    ];

    const preview = [
      makeItem(1, 100, tax('NAO_OPTANTE', 1708, 1, [{ taxType: 'IR', rate: 0, amount: 5 }])),
      makeItem(2, 200, tax('NAO_OPTANTE', 1708, 1, [{ taxType: 'IR', rate: 0, amount: 15 }])),
    ];

    const result = applyPreviewToItems(current, preview);

    expect(result[0].taxGroups[0].backendItems).toEqual([{ taxType: 'IR', rate: 0, amount: 5 }]);
    expect(result[1].taxGroups[0].backendItems).toEqual([{ taxType: 'IR', rate: 0, amount: 15 }]);
  });

  it('itens calculados são copiados (sem alias)', () => {
    const current = [
      editState(1, '100', [{ ...DEFAULT_TAX_GROUP, taxTipo: 'NAO_OPTANTE', codEfd: '1708', codigoReceita: 1 }]),
    ];

    const preview = [
      makeItem(1, 100, tax('NAO_OPTANTE', 1708, 1, [{ taxType: 'IR', rate: 0, amount: 10 }])),
    ];

    const result = applyPreviewToItems(current, preview);

    const items = result[0].taxGroups[0].backendItems;
    expect(items).not.toBe(preview[0].tax?.calculatedItems);
    expect(items[0]).not.toBe(preview[0].tax?.calculatedItems?.[0]);
  });

  it('prévia com menos grupos que o item atual → grupos sem prévia são mantidos', () => {
    const current = [
      editState(
        1,
        '100',
        [
          { ...DEFAULT_TAX_GROUP, taxTipo: 'NAO_OPTANTE', codEfd: '1708', codigoReceita: 1 },
          { ...DEFAULT_TAX_GROUP, taxTipo: 'NAO_OPTANTE', codEfd: '1709', codigoReceita: 2 },
        ]
      ),
    ];

    const preview = [
      makeItem(1, 100, tax('NAO_OPTANTE', 1708, 1, [{ taxType: 'IR', rate: 0, amount: 5 }])),
    ];

    const result = applyPreviewToItems(current, preview);

    // Primeiro grupo atualizado com prévia
    expect(result[0].taxGroups[0].backendItems).toEqual([{ taxType: 'IR', rate: 0, amount: 5 }]);
    // Segundo grupo sem prévia → mantido como está
    expect(result[0].taxGroups[1].codEfd).toBe('1709');
  });
});
