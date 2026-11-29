import { useRef, useState } from 'react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Drawer } from '../../components/Drawer';
import { Input } from '../../components/Input';
import { MaskedInput } from '../../components/MaskedInput';
import { Select } from '../../components/Select';
import { useToast } from '../../../contexts/ToastContext';
import {
  findEmpresaByCnpj,
  previewPaymentNote,
  savePaymentNote,
  updatePaymentNote,
} from '../../../services/api';
import { formatCNPJ, formatCurrency, parseBRCurrency, toInputDate } from '../../../lib/utils';
import type { PaymentNoteDto } from '../../../types';
import {
  applyPreviewToItems,
  DEFAULT_ITEM,
  editStateToItem,
  itemToEditState,
  NpItemEditorV2,
  type ItemEditState,
} from './NpItemEditorV2';
import QuickFormEmpresaV2 from './QuickFormEmpresaV2';

export interface NotaFormProps {
  isOpen: boolean;
  mode: 'novo' | 'editar';
  record: PaymentNoteDto | null;
  onClose: () => void;
  onSuccess: (saved: PaymentNoteDto, mode: 'novo' | 'editar') => void;
}

/** Data de hoje em yyyy-MM-dd (fuso local) para a regra "não futura". */
function hojeInput(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Formulário único de Nota de Pagamento (novo/editar) — §8.4 / T4.10. */
export default function NotaForm({ isOpen, mode, record, onClose, onSuccess }: NotaFormProps) {
  const { success: toastSuccess } = useToast();

  const [numeroNp, setNumeroNp] = useState(record?.numeroNp?.toString() ?? '');
  const [dataLiquidacao, setDataLiquidacao] = useState(
    record?.dataLiquidacao ? toInputDate(record.dataLiquidacao) : ''
  );
  const [docOrigin, setDocOrigin] = useState(record?.docOrigin ?? '');
  const [status, setStatus] = useState<PaymentNoteDto['status']>(record?.status ?? 'A_PAGAR');
  const [cnpj, setCnpj] = useState(record?.empresa?.cnpj ? formatCNPJ(record.empresa.cnpj) : '');
  const [cnpjValid, setCnpjValid] = useState(!!record);
  const [cnpjLoading, setCnpjLoading] = useState(false);
  const [cnpjError, setCnpjError] = useState<string | null>(null);
  const [empresaNome, setEmpresaNome] = useState(record?.empresa?.nome ?? '');
  const [datePayment, setDatePayment] = useState(
    record?.datePayment ? toInputDate(record.datePayment) : ''
  );
  const [npItems, setNpItems] = useState<ItemEditState[]>(() =>
    record?.items?.length ? record.items.map(itemToEditState) : [{ ...DEFAULT_ITEM }]
  );
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [quickEmpresaOpen, setQuickEmpresaOpen] = useState(false);

  const initialState = useRef(
    JSON.stringify({ numeroNp, dataLiquidacao, docOrigin, status, cnpj, datePayment, npItems })
  );
  const dirty = JSON.stringify({
    numeroNp, dataLiquidacao, docOrigin, status, cnpj, datePayment, npItems,
  }) !== initialState.current;

  function updateItem(idx: number, next: ItemEditState) {
    setNpItems(prev => prev.map((it, i) => (i === idx ? next : it)));
  }
  function removeItem(idx: number) {
    setNpItems(prev => prev.filter((_, i) => i !== idx));
  }
  function addItem() {
    setNpItems(prev => [...prev, { ...DEFAULT_ITEM }]);
  }

  function handleCnpj(valor: string) {
    setCnpj(valor);
    setCnpjValid(false);
    setCnpjError(null);
    setEmpresaNome('');
  }

  async function handleCnpjBlur() {
    const raw = cnpj.replace(/\D/g, '');
    if (raw.length !== 14) {
      setCnpjError('CNPJ inválido. Deve conter 14 dígitos.');
      setCnpjValid(false);
      return;
    }
    if (record && raw === record.empresa?.cnpj) {
      setCnpjValid(true);
      setEmpresaNome(record.empresa.nome);
      setCnpjError(null);
      return;
    }
    setCnpjLoading(true);
    setCnpjError(null);
    const result = await findEmpresaByCnpj(raw);
    if (result.data) {
      setCnpjValid(true);
      setEmpresaNome(result.data.nome);
    } else {
      setCnpjValid(false);
      setCnpjError('Empresa não encontrada para este CNPJ. Cadastre a empresa primeiro.');
    }
    setCnpjLoading(false);
  }

  function validar(): string | null {
    if (!numeroNp || !dataLiquidacao || !docOrigin) {
      return 'Preencha todos os campos obrigatórios: Nº NP, Data e Doc. Origem.';
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataLiquidacao)) {
      return 'Data de liquidação inválida.';
    }
    if (dataLiquidacao > hojeInput()) {
      return 'A data de liquidação não pode ser no futuro.';
    }
    if (!cnpjValid) {
      return 'Valide o CNPJ antes de salvar.';
    }
    if (status === 'PAGA' && !datePayment) {
      return 'A Data de Pagamento é obrigatória quando o status é PAGA.';
    }
    if (npItems.length === 0) {
      return 'Adicione pelo menos um item.';
    }
    if (npItems.some(it => !(parseBRCurrency(it.value) > 0))) {
      return 'Todos os itens devem ter um valor maior que zero.';
    }
    for (const it of npItems) {
      for (const g of it.taxGroups) {
        if (g.taxTipo === 'NAO_OPTANTE' && g.codEfd && g.codigoReceita == null) {
          return `Selecione o Código de Receita para o grupo com Cód. EFD ${g.codEfd}.`;
        }
      }
    }
    return null;
  }

  /** PaymentNoteDto completo; as funções da API formatam as datas para dd/MM/yyyy. (T-03) */
  function buildPayload(): PaymentNoteDto {
    return {
      ...(record ?? {}),
      numeroNp: parseInt(numeroNp, 10),
      dataLiquidacao,
      empresa: { nome: empresaNome, cnpj: cnpj.replace(/\D/g, '') },
      docOrigin: docOrigin.trim(),
      status,
      items: npItems.map(editStateToItem),
      datePayment: status === 'PAGA' && datePayment ? datePayment : null,
    };
  }

  async function handlePreview() {
    const msg = validar();
    if (msg) {
      setError(msg);
      return;
    }
    setPreviewLoading(true);
    const result = await previewPaymentNote(buildPayload());
    setPreviewLoading(false);
    if (!result.data) {
      setError(result.errorMessage ?? 'Não foi possível calcular a prévia.');
      return;
    }
    setNpItems(prev => applyPreviewToItems(prev, result.data?.items));
    toastSuccess('Prévia dos impostos calculada.');
  }

  function handleSalvar() {
    setError(null);
    const msg = validar();
    if (msg) {
      setError(msg);
      return;
    }
    setConfirmOpen(true);
  }

  async function handleSaveConfirmed() {
    setConfirmOpen(false);
    setError(null);
    setLoading(true);
    const payload = buildPayload();
    const result = mode === 'editar'
      ? await updatePaymentNote(payload)
      : await savePaymentNote(payload);
    setLoading(false);

    if (result.data) {
      toastSuccess(
        mode === 'editar'
          ? 'Payment Note atualizada!'
          : 'Payment Note cadastrada com sucesso!'
      );
      onSuccess(result.data, mode);
    } else {
      setError(result.errorMessage ?? 'Erro ao salvar Payment Note.');
    }
  }

  const totalItens = npItems.reduce((soma, it) => soma + (parseBRCurrency(it.value) || 0), 0);
  const gruposComPrevia = npItems.reduce(
    (soma, it) => soma + it.taxGroups.filter(g => g.backendItems.length > 0).length,
    0
  );
  const ajustesManuais = npItems.reduce(
    (soma, it) => soma + it.taxGroups.filter(g => g.isManualAdjustment).length,
    0
  );

  const warning = mode === 'editar'
    ? 'Ao salvar, o backend recalculará os impostos automaticamente a partir do Código EFD, a menos que o Ajuste Manual esteja ativado.'
    : 'Atenção: Ao salvar, o backend recalculará os impostos automaticamente a partir do Código EFD, a menos que o Ajuste Manual esteja ativado.';

  return (
    <>
      <Drawer
        isOpen={isOpen}
        onClose={onClose}
        title={mode === 'editar' ? 'Editar Nota de Pagamento' : 'Nova Nota de Pagamento'}
        size="full"
        dirty={dirty}
        onDiscard={() => setError(null)}
      >
        <form
          onSubmit={e => {
            e.preventDefault();
            handleSalvar();
          }}
          className="grid grid-cols-1 lg:grid-cols-[1fr_20rem] gap-4 items-start"
        >
          <div className="space-y-4">
            {error && <Alert variant="danger">{error}</Alert>}

            <Card className="p-4 space-y-3">
              <h3 className="text-sm font-bold text-ui-text">Dados da Nota</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                <Input
                  id="nota-numero"
                  label="Nº NP"
                  type="number"
                  placeholder="2024001"
                  value={numeroNp}
                  onChange={e => setNumeroNp(e.target.value)}
                  required
                  disabled={mode === 'editar'}
                />
                <Input
                  id="nota-data-liquidacao"
                  label="Data de Liquidação"
                  type="date"
                  value={dataLiquidacao}
                  onChange={e => setDataLiquidacao(e.target.value)}
                  hint="Não pode ser futura."
                  required
                />
                <Input
                  id="nota-doc-origem"
                  label="Doc. Origem"
                  placeholder="DOC-001"
                  value={docOrigin}
                  onChange={e => setDocOrigin(e.target.value)}
                  required
                />
                <Select
                  id="nota-status"
                  label="Status"
                  value={status}
                  onChange={e => {
                    const novo = e.target.value as PaymentNoteDto['status'];
                    setStatus(novo);
                    if (novo !== 'PAGA') setDatePayment('');
                  }}
                >
                  <option value="A_PAGAR">A PAGAR</option>
                  <option value="PAGA">PAGA</option>
                  <option value="CANCELADA">CANCELADA</option>
                </Select>
                {status === 'PAGA' && (
                  <Input
                    id="nota-data-pagamento"
                    label="Data de Pagamento"
                    type="date"
                    value={datePayment}
                    onChange={e => setDatePayment(e.target.value)}
                    hint="Obrigatório quando o status é PAGA."
                  />
                )}
              </div>
            </Card>

            <Card className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-ui-text">Empresa</h3>
                <button
                  type="button"
                  onClick={() => setQuickEmpresaOpen(true)}
                  className="text-xs text-ui-link hover:text-ui-text"
                >
                  + Cadastrar empresa
                </button>
              </div>
              <div className="flex items-end gap-3">
                <MaskedInput
                  id="nota-cnpj"
                  label="CNPJ da Empresa"
                  mask="cnpj"
                  placeholder="XX.XXX.XXX/XXXX-XX"
                  value={cnpj}
                  onValueChange={handleCnpj}
                  onBlur={handleCnpjBlur}
                  error={cnpjError ?? undefined}
                  required
                  className="flex-1 mb-0"
                />
                {cnpjLoading && <span className="text-xs text-ui-muted mb-4">Buscando…</span>}
              </div>
              {cnpjValid && empresaNome && (
                <p className="text-xs text-ui-success">✔ {empresaNome}</p>
              )}
            </Card>

            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-ui-text">Itens e Tributação</h3>
                <span className="text-xs text-ui-muted font-mono">{formatCurrency(totalItens)}</span>
              </div>

              {npItems.map((item, idx) => (
                <NpItemEditorV2
                  key={idx}
                  idx={idx}
                  item={item}
                  total={npItems.length}
                  dataLiquidacao={dataLiquidacao || undefined}
                  nomeEmpresaNp={empresaNome || undefined}
                  onChange={updateItem}
                  onRemove={removeItem}
                  onPreview={handlePreview}
                  previewLoading={previewLoading}
                />
              ))}

              <Button type="button" variant="secondary" onClick={addItem} className="w-full">
                + Adicionar Item
              </Button>
            </Card>
          </div>

          <Card className="p-4 space-y-3 lg:sticky lg:top-4">
            <h3 className="text-sm font-bold text-ui-text">Resumo</h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-ui-muted">Itens</span>
                <span className="font-mono text-ui-text">{npItems.length}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ui-muted">Total</span>
                <span className="font-mono font-bold text-ui-text">{formatCurrency(totalItens)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ui-muted">Prévias calculadas</span>
                <span className="font-mono text-ui-text">{gruposComPrevia}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ui-muted">Ajustes manuais</span>
                <span className="font-mono text-ui-text">{ajustesManuais}</span>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={handlePreview}
              loading={previewLoading}
              className="w-full"
            >
              Calcular prévia
            </Button>
            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              {mode === 'editar' ? 'Salvar alterações' : 'Cadastrar Nota de Pagamento'}
            </Button>
            <Button type="button" variant="ghost" onClick={onClose} disabled={loading} className="w-full">
              Cancelar
            </Button>
          </Card>
        </form>
      </Drawer>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleSaveConfirmed}
        title={mode === 'editar' ? 'Confirmar Alterações na Nota de Pagamento' : 'Confirmar Cadastro de Nota de Pagamento'}
        warning={warning}
        message={mode === 'editar'
          ? 'Deseja mesmo atualizar as informações desta Nota de Pagamento?'
          : 'Tem certeza de que deseja cadastrar esta Nota de Pagamento?'}
        confirmLabel="Sim, Salvar"
        cancelLabel="Cancelar"
        confirmVariant="primary"
        loading={loading}
      />

      <QuickFormEmpresaV2
        isOpen={quickEmpresaOpen}
        onClose={() => setQuickEmpresaOpen(false)}
        onCreated={empresa => {
          setCnpj(formatCNPJ(empresa.cnpj));
          setEmpresaNome(empresa.nome);
          setCnpjValid(true);
          setCnpjError(null);
          setQuickEmpresaOpen(false);
        }}
      />
    </>
  );
}
