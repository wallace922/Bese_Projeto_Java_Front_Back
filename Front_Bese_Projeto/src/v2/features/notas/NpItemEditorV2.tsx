import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_TAX_GROUP,
  type ItemEditState,
  type TaxGroupState,
} from '../../../components/NpItemEditor';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import TaxAdjustmentPanelV2 from './TaxAdjustmentPanelV2';
import { findEmpresaByCnpj, getOpcoesReceitaPorEfd } from '../../../services/api';
import { parseBRCurrency } from '../../../lib/utils';
import type { OptanteStatus, TaxRuleOption } from '../../../types';

// PORTE 1:1 de src/components/NpItemEditor.tsx (TaxGroupEditor + NpItemEditor).
// Os helpers fiscais são IMPORTADOS do arquivo congelado (PLANO §5.4) e não copiados.
// Somente JSX/classes trocadas; a lógica de estado, validação de EFD, prévia e
// beneficiário permanece linha a linha.

export {
  applyPreviewToItems,
  DEFAULT_ITEM,
  editStateToItem,
  itemToEditState,
} from '../../../components/NpItemEditor';
export type { ItemEditState, TaxGroupState } from '../../../components/NpItemEditor';

/** Cópia do helper privado da v1 (não exportado). */
function semPrevia(group: TaxGroupState): TaxGroupState {
  return {
    ...group,
    backendItems: [],
    manualItems: [],
    isManualAdjustment: false,
  };
}

interface TaxGroupEditorProps {
  groupIdx: number;
  group: TaxGroupState;
  totalGroups: number;
  dataLiquidacao?: string;
  onChange: (groupIdx: number, next: TaxGroupState) => void;
  onRemove: (groupIdx: number) => void;
  onPreview?: () => void;
  previewLoading?: boolean;
}

function TaxGroupEditor({
  groupIdx,
  group,
  totalGroups,
  dataLiquidacao,
  onChange,
  onRemove,
  onPreview,
  previewLoading,
}: TaxGroupEditorProps) {
  const [opcoes, setOpcoes] = useState<TaxRuleOption[]>([]);
  const [opcoesLoading, setOpcoesLoading] = useState(false);
  const [opcoesError, setOpcoesError] = useState<string | null>(null);
  const lastFetchedKey = useRef<string>('');

  function set(patch: Partial<TaxGroupState>) {
    onChange(groupIdx, { ...group, ...patch });
  }

  const fetchOpcoes = useCallback(async (forcedEfd?: string, forcedDate?: string) => {
    const targetEfd = forcedEfd ?? group.codEfd;
    const targetDate = forcedDate ?? dataLiquidacao;
    const codEfdNum = parseInt(targetEfd, 10);

    if (group.taxTipo !== 'NAO_OPTANTE' || !targetEfd || isNaN(codEfdNum) || !targetDate) return;

    const fetchKey = `${targetEfd}_${targetDate}`;
    if (lastFetchedKey.current === fetchKey) return;
    lastFetchedKey.current = fetchKey;

    setOpcoesLoading(true);
    setOpcoesError(null);

    const result = await getOpcoesReceitaPorEfd(codEfdNum, targetDate);
    setOpcoesLoading(false);

    if (result.errorMessage) {
      setOpcoesError('Erro ao buscar opções de receita para este EFD.');
      setOpcoes([]);
      return;
    }

    const lista = result.data ?? [];
    setOpcoes(lista);

    if (lista.length === 1) {
      set({ codigoReceita: lista[0].codigoReceita });
    } else if (lista.length > 1) {
      const currentRec = group.codigoReceita;
      const existsInList = currentRec != null && lista.some(o => o.codigoReceita === currentRec);
      if (!existsInList) set({ codigoReceita: null });
    } else {
      setOpcoesError('Nenhuma regra de imposto vigente para este EFD nesta data.');
      set({ codigoReceita: null });
    }
  }, [group.taxTipo, group.codEfd, group.codigoReceita, dataLiquidacao]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (group.taxTipo === 'NAO_OPTANTE' && group.codEfd && dataLiquidacao) {
      const codEfdNum = parseInt(group.codEfd, 10);
      if (!isNaN(codEfdNum)) fetchOpcoes(group.codEfd, dataLiquidacao);
    } else if (!group.codEfd || group.taxTipo === 'OPTANTE') {
      setOpcoes([]);
      setOpcoesError(null);
      lastFetchedKey.current = '';
    }
  }, [group.taxTipo, group.codEfd, dataLiquidacao, fetchOpcoes]);

  return (
    <div className="rounded-ui-md border border-ui-border bg-ui-surface-2 p-3 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-ui-muted font-bold">
          <span className="text-ui-warning mr-1">◆</span>
          Grupo de Imposto {groupIdx + 1}
        </span>
        {totalGroups > 1 && (
          <button
            type="button"
            onClick={() => onRemove(groupIdx)}
            className="text-[10px] text-ui-danger hover:text-ui-text border border-ui-danger px-2 py-0.5 rounded transition-colors"
          >
            ✕ Remover grupo
          </button>
        )}
      </div>

      <div className="w-48">
        <Select
          id={`tax-tipo-${groupIdx}`}
          label="Tipo de Tributação"
          value={group.taxTipo}
          onChange={e => {
            set(semPrevia({
              ...group,
              taxTipo: e.target.value as OptanteStatus,
              codEfd: '',
              codigoReceita: null,
            }));
            setOpcoes([]);
            setOpcoesError(null);
            lastFetchedKey.current = '';
          }}
        >
          <option value="OPTANTE">OPTANTE</option>
          <option value="NAO_OPTANTE">NÃO OPTANTE</option>
        </Select>
      </div>

      {group.taxTipo === 'NAO_OPTANTE' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3 items-end">
            <Input
              id={`tax-efd-${groupIdx}`}
              label="Cód. EFD"
              type="number"
              placeholder="Ex: 1708"
              value={group.codEfd}
              onChange={e => {
                set(semPrevia({
                  ...group,
                  codEfd: e.target.value,
                  codigoReceita: null,
                }));
                lastFetchedKey.current = '';
                setOpcoes([]);
                setOpcoesError(null);
              }}
              onBlur={() => fetchOpcoes()}
              className="w-36"
            />
            {onPreview && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={previewLoading}
                disabled={!group.codEfd || previewLoading}
                onClick={onPreview}
                className="mb-4 min-w-0 px-3"
              >
                Prévia
              </Button>
            )}
            {opcoesLoading && (
              <span className="text-xs text-ui-muted mb-4">Buscando regras…</span>
            )}
          </div>

          {opcoesError && (
            <Alert variant="warning" onClose={() => setOpcoesError(null)}>
              {opcoesError}
            </Alert>
          )}

          {opcoes.length > 1 && (
            <div>
              <Select
                id={`tax-receita-${groupIdx}`}
                label="Código de Receita *"
                value={group.codigoReceita != null ? String(group.codigoReceita) : ''}
                onChange={e => set(semPrevia({
                  ...group,
                  codigoReceita: e.target.value ? Number(e.target.value) : null,
                }))}
                className="max-w-xs"
              >
                <option value="">Selecione…</option>
                {opcoes.map(o => (
                  <option key={o.codigoReceita} value={o.codigoReceita}>
                    {o.codigoReceita} — {o.description}
                  </option>
                ))}
              </Select>
              <p className="text-xs text-ui-warning mt-1">
                ⚠ Este EFD possui múltiplos códigos de receita. Selecione o correto para prosseguir.
              </p>
            </div>
          )}

          {opcoes.length === 1 && group.codigoReceita != null && (
            <p className="text-xs text-ui-success">
              ✔ Código de receita {group.codigoReceita} selecionado automaticamente
              — {opcoes[0].description}
            </p>
          )}

          {group.backendItems.length > 0 && (
            <div>
              <TaxAdjustmentPanelV2
                items={group.backendItems}
                onChange={(items, manual) =>
                  set({ manualItems: items, isManualAdjustment: manual })
                }
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export interface NpItemEditorV2Props {
  idx: number;
  item: ItemEditState;
  total: number;
  /** Data de liquidação da NP (yyyy-MM-dd ou dd/MM/yyyy) — usada para buscar opções de receita */
  dataLiquidacao?: string;
  /** Nome da empresa da NP — exibido como herança padrão */
  nomeEmpresaNp?: string;
  onChange: (idx: number, next: ItemEditState) => void;
  onRemove: (idx: number) => void;
  /** Callback para calcular a prévia dos impostos (D-07) */
  onPreview?: () => void;
  previewLoading?: boolean;
}

export function NpItemEditorV2({
  idx,
  item,
  total,
  dataLiquidacao,
  nomeEmpresaNp,
  onChange,
  onRemove,
  onPreview,
  previewLoading,
}: NpItemEditorV2Props) {
  const [beneficiarioLoading, setBeneficiarioLoading] = useState(false);
  const [beneficiarioError, setBeneficiarioError] = useState<string | null>(null);

  function set(patch: Partial<ItemEditState>) {
    onChange(idx, { ...item, ...patch });
  }

  function setGroup(groupIdx: number, next: TaxGroupState) {
    const taxGroups = item.taxGroups.map((g, i) => (i === groupIdx ? next : g));
    set({ taxGroups });
  }

  function addGroup() {
    set({ taxGroups: [...item.taxGroups, { ...DEFAULT_TAX_GROUP }] });
  }

  function removeGroup(groupIdx: number) {
    if (item.taxGroups.length <= 1) return;
    set({ taxGroups: item.taxGroups.filter((_, i) => i !== groupIdx) });
  }

  const fetchBeneficiaria = useCallback(async () => {
    const cnpj = item.beneficiarioCnpj.replace(/\D/g, '');
    if (!cnpj) {
      set({ beneficiaria: null });
      setBeneficiarioError(null);
      return;
    }
    if (cnpj.length !== 14) {
      setBeneficiarioError('CNPJ deve ter 14 dígitos.');
      set({ beneficiaria: null });
      return;
    }

    setBeneficiarioLoading(true);
    setBeneficiarioError(null);
    const result = await findEmpresaByCnpj(cnpj);
    setBeneficiarioLoading(false);

    if (result.data) {
      set({ beneficiaria: result.data });
      setBeneficiarioError(null);
    } else {
      set({ beneficiaria: null });
      setBeneficiarioError(
        result.status === 404
          ? 'Empresa não encontrada. Cadastre-a antes de vincular.'
          : 'Erro ao buscar empresa.'
      );
    }
  }, [item.beneficiarioCnpj]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="rounded-ui-lg border border-ui-border bg-ui-surface p-4 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-widest text-ui-muted font-bold">
          <span className="text-ui-warning mr-1">▶</span>Item {idx + 1}
        </span>
        {total > 1 && (
          <button
            type="button"
            onClick={() => onRemove(idx)}
            className="text-[10px] text-ui-danger hover:text-ui-text border border-ui-danger px-2 py-0.5 rounded transition-colors"
          >
            ✕ Remover
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <Input
            id={`item-desc-${idx}`}
            label="Descrição (opcional)"
            placeholder="Ex: Serviço de manutenção"
            value={item.description}
            onChange={e => set({ description: e.target.value })}
          />
        </div>
        <Input
          id={`item-valor-${idx}`}
          label="Valor (R$)"
          type="text"
          placeholder="Ex: 1.500,00"
          value={item.value}
          onChange={e => {
            const value = e.target.value;
            set({
              value,
              taxGroups: item.taxGroups.map(semPrevia),
            });
          }}
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-ui-muted font-bold">Tributação</p>
        <div className="space-y-2">
          {item.taxGroups.map((group, groupIdx) => (
            <TaxGroupEditor
              key={groupIdx}
              groupIdx={groupIdx}
              group={group}
              totalGroups={item.taxGroups.length}
              dataLiquidacao={dataLiquidacao}
              onChange={setGroup}
              onRemove={removeGroup}
              onPreview={onPreview}
              previewLoading={previewLoading}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={addGroup}
          className="w-full text-xs text-ui-link hover:text-ui-text border border-dashed border-ui-border hover:border-ui-border-strong rounded-ui-md py-2 transition-colors flex items-center justify-center gap-1.5"
        >
          <span className="text-base leading-none">+</span>
          Adicionar grupo de imposto
        </button>

        {item.taxGroups.length > 1 && (
          <p className="text-[10px] text-ui-muted text-center">
            Todos os grupos incidem sobre o mesmo valor (R$ {' '}
            {parseBRCurrency(item.value)?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) ?? item.value}).
            O total da NP não é duplicado.
          </p>
        )}
      </div>

      <div className="border-t border-ui-border pt-3 space-y-2">
        <p className="text-xs uppercase tracking-widest text-ui-muted font-bold">
          Beneficiário do Imposto
        </p>

        <div className="flex gap-3 items-end">
          <Input
            id={`beneficiario-cnpj-${idx}`}
            label="CNPJ do Beneficiário (opcional)"
            type="text"
            placeholder={nomeEmpresaNp ? `Herdará: ${nomeEmpresaNp}` : 'CNPJ sem formatação'}
            value={item.beneficiarioCnpj}
            onChange={e => {
              set({ beneficiarioCnpj: e.target.value.replace(/\D/g, ''), beneficiaria: null });
              setBeneficiarioError(null);
            }}
            onBlur={fetchBeneficiaria}
            className="w-48 mb-0"
            maxLength={14}
          />
          {beneficiarioLoading && (
            <span className="text-xs text-ui-muted mb-2">Buscando empresa…</span>
          )}
        </div>

        {item.beneficiaria && !beneficiarioLoading && (
          <p className="text-xs text-ui-success">
            ✔ <strong>{item.beneficiaria.nome}</strong> — {item.beneficiaria.cnpj}
          </p>
        )}

        {!item.beneficiarioCnpj && !item.beneficiaria && (
          <p className="text-xs text-ui-muted italic">
            Deixe em branco para usar o CNPJ da NP
            {nomeEmpresaNp ? ` (${nomeEmpresaNp})` : ''}.
          </p>
        )}

        {beneficiarioError && (
          <Alert variant="danger" onClose={() => setBeneficiarioError(null)}>
            {beneficiarioError}
          </Alert>
        )}
      </div>
    </div>
  );
}

export default NpItemEditorV2;
