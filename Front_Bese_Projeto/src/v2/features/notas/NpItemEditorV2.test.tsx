import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import * as api from '../../../services/api';
import * as fiscal from '../../lib/npItemEditor';
import NpItemEditorV2, {
  applyPreviewToItems,
  DEFAULT_ITEM,
  editStateToItem,
  itemToEditState,
} from './NpItemEditorV2';

vi.mock('../../../services/api', () => ({
  getOpcoesReceitaPorEfd: vi.fn(),
  findEmpresaByCnpj: vi.fn(),
}));

const noop = () => {};

describe('NpItemEditorV2 (porte 1:1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reexporta os helpers congelados do lib fiscal sem copiar a lógica', () => {
    expect(itemToEditState).toBe(fiscal.itemToEditState);
    expect(editStateToItem).toBe(fiscal.editStateToItem);
    expect(applyPreviewToItems).toBe(fiscal.applyPreviewToItems);
    expect(DEFAULT_ITEM).toBe(fiscal.DEFAULT_ITEM);
  });

  it('busca opções de EFD e seleciona automaticamente quando há uma única regra', async () => {
    vi.mocked(api.getOpcoesReceitaPorEfd).mockResolvedValue({
      data: [{
        id: 1,
        codEfd: 1708,
        codigoReceita: 1234,
        description: 'IRPJ',
        dataInicioVigencia: '2025-01-01',
        dataFimVigencia: null,
        items: [],
      }],
      status: 200,
      errorMessage: null,
    });

    const onChange = vi.fn();
    await act(async () => {
      render(
        <NpItemEditorV2
          idx={0}
          item={{
            ...DEFAULT_ITEM,
            value: '1500',
            taxGroups: [{
              taxTipo: 'NAO_OPTANTE',
              codEfd: '1708',
              codigoReceita: null,
              backendItems: [],
              manualItems: [],
              isManualAdjustment: false,
            }],
          }}
          total={1}
          dataLiquidacao="2025-01-15"
          onChange={onChange}
          onRemove={noop}
        />
      );
    });

    // NpItemEditorV2 é controlado: o valor é propagado via onChange (como na v1).
    await waitFor(() => {
      expect(api.getOpcoesReceitaPorEfd).toHaveBeenCalledWith(1708, '2025-01-15');
      expect(onChange).toHaveBeenCalledWith(0, expect.objectContaining({
        taxGroups: [expect.objectContaining({ codigoReceita: 1234 })],
      }));
    });
  });
});
