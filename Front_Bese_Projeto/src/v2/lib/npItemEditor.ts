import type { EmpresaDto, OptanteStatus, PaymentNoteItemDto, TaxCalculatedItem, TaxDto } from '../../types';
import { parseBRCurrency } from '../../lib/utils';

// ── Estado de um grupo de imposto ─────────────────────────────────────────────

/**
 * Estado de edição de UM grupo de imposto dentro de um item.
 * Um item pode ter N grupos (ex.: IR + CSLL com codEfd diferentes).
 * Todos incidem sobre o mesmo `value` do item.
 */
export interface TaxGroupState {
  taxTipo: OptanteStatus;
  codEfd: string;
  /** Código de receita selecionado pelo usuário (quando há múltiplas opções) */
  codigoReceita: number | null;
  backendItems: TaxCalculatedItem[];
  manualItems: TaxCalculatedItem[];
  isManualAdjustment: boolean;
}

export const DEFAULT_TAX_GROUP: TaxGroupState = {
  taxTipo: 'OPTANTE',
  codEfd: '',
  codigoReceita: null,
  backendItems: [],
  manualItems: [],
  isManualAdjustment: false,
};

// ── Estado do item de NP ──────────────────────────────────────────────────────

export interface ItemEditState {
  id?: number;
  description: string;
  value: string;
  /** Lista de grupos de imposto — substitui os campos únicos taxTipo/codEfd/etc. */
  taxGroups: TaxGroupState[];
  /** CNPJ do beneficiário digitado pelo usuário (diferente do CNPJ da NP) */
  beneficiarioCnpj: string;
  /** Empresa beneficiária resolvida (após lookup por CNPJ) */
  beneficiaria: EmpresaDto | null;
}

export const DEFAULT_ITEM: ItemEditState = {
  description: '',
  value: '',
  taxGroups: [{ ...DEFAULT_TAX_GROUP }],
  beneficiarioCnpj: '',
  beneficiaria: null,
};

// ── Helpers de conversão ──────────────────────────────────────────────────────

/** Converte um TaxDto do backend em TaxGroupState de edição. */
function taxDtoToGroup(tax: TaxDto): TaxGroupState {
  return {
    taxTipo: tax.tipo,
    codEfd: tax.codEfd ? String(tax.codEfd) : '',
    codigoReceita: tax.codigoReceita ?? null,
    backendItems: tax.calculatedItems?.map(i => ({ ...i })) ?? [],
    manualItems: tax.calculatedItems?.map(i => ({ ...i })) ?? [],
    isManualAdjustment: tax.manualAdjustment ?? false,
  };
}

/** Resolve a lista de TaxDto do item — usa `taxes` (novo) ou `tax` singular (legado). */
function resolveTaxDtos(item: PaymentNoteItemDto): TaxDto[] {
  if (item.taxes && item.taxes.length > 0) return item.taxes;
  if (item.tax) return [item.tax];
  return [];
}

export function itemToEditState(item: PaymentNoteItemDto): ItemEditState {
  const taxDtos = resolveTaxDtos(item);
  const taxGroups: TaxGroupState[] = taxDtos.length > 0
    ? taxDtos.map(taxDtoToGroup)
    : [{ ...DEFAULT_TAX_GROUP }];

  return {
    id: item.id,
    description: item.description ?? '',
    value: String(item.value),
    taxGroups,
    beneficiarioCnpj: item.empresaBeneficiaria?.cnpj ?? '',
    beneficiaria: item.empresaBeneficiaria ?? null,
  };
}

export function editStateToItem(s: ItemEditState): PaymentNoteItemDto {
  const taxes: TaxDto[] = s.taxGroups.map(g => {
    const isManual = g.isManualAdjustment && g.manualItems.length > 0;
    return {
      tipo: g.taxTipo,
      codEfd: g.taxTipo === 'NAO_OPTANTE' && g.codEfd ? parseInt(g.codEfd, 10) : null,
      ...(g.codigoReceita != null ? { codigoReceita: g.codigoReceita } : {}),
      ...(isManual
        ? { manualAdjustment: true, calculatedItems: g.manualItems }
        : {}),
    };
  });

  return {
    ...(s.id !== undefined ? { id: s.id } : {}),
    description: s.description,
    value: parseBRCurrency(s.value) || 0,
    // Envia o novo campo taxes (lista) — backend já suporta
    taxes,
    // Mantém o campo tax legado com o primeiro grupo (para frontend mais antigo / rollback)
    tax: taxes[0],
    empresaBeneficiaria: s.beneficiaria ?? null,
  };
}

/**
 * Aplica o resultado da prévia (itens retornados pelo backend) sobre o estado
 * de edição atual.
 *
 * Regras:
 * - O backend devolve os itens na mesma ordem enviada; cada item devolve os
 *   grupos de imposto na mesma ordem. O pareamento é por índice.
 * - Se o grupo está em ajuste manual, preservamos o baseline automático
 *   (backendItems) e apenas confirmamos os valores manuais (manualItems).
 * - Se o grupo está automático, atualizamos baseline e valores manuais.
 */
export function applyPreviewToItems(
  current: ItemEditState[],
  previewItems: PaymentNoteItemDto[] | undefined,
): ItemEditState[] {
  if (!previewItems || previewItems.length === 0) return current;

  return current.map((item, idx) => {
    const previewItem = previewItems[idx];
    if (!previewItem) return item;

    const previewTaxes = resolveTaxDtos(previewItem);

    const taxGroups = item.taxGroups.map((group, groupIdx) => {
      const previewTax = previewTaxes[groupIdx];
      if (!previewTax) return group;

      const calculado = (previewTax.calculatedItems ?? []).map(i => ({ ...i }));

      if (group.isManualAdjustment) {
        return {
          ...group,
          // mantém o baseline automático anterior para o botão "Restaurar"
          manualItems: calculado.length > 0 ? calculado : group.manualItems,
        };
      }

      return {
        ...group,
        backendItems: calculado,
        manualItems: calculado.map(i => ({ ...i })),
        isManualAdjustment: false,
      };
    });

    return { ...item, taxGroups };
  });
}
