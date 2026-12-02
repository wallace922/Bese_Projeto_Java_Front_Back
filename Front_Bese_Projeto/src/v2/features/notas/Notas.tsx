import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { useDrawerRoute } from '../../hooks/useDrawerRoute';
import { useListPage } from '../../hooks/useListPage';
import { useToast } from '../../../contexts/ToastContext';
import { ActionIcon, EditIcon, DeleteIcon } from '../../components/ActionIcon';
import { DeleteImpactDialog } from '../../components/DeleteImpactDialog';
import {
  findNpByNumeroEAno,
  getAllNp,
  NP_STATUS_CHANGED_EVENT,
  getImpactoNp,
  deleteNp,
  type DeleteImpact,
} from '../../../services/api';
import { formatCurrency, formatDate } from '../../../lib/utils';
import type { PaymentNoteDto } from '../../../types';
import NotaViewDrawer from './NotaViewDrawer';
import NotaForm from './NotaForm';
import PaymentStatusBadgeV2 from './PaymentStatusBadgeV2';
import { VinculoDrawer } from '../vinculos/VinculoDrawer';

/** Extrai o ano da data da NP (dd/MM/yyyy ou yyyy-MM-dd). */
export function extractNpYear(data: string): number {
  const partes = data.includes('/') ? data.split('/') : data.split('-');
  const ano = data.includes('/') ? partes[partes.length - 1] : partes[0];
  return parseInt(ano, 10);
}

/** Tela de Notas de Pagamento — lista e visualização (§8.4, T4.9). */
export default function Notas() {
  const { error: toastError, success: toastSuccess } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtro, setFiltro] = useState('');
  const [numeroBusca, setNumeroBusca] = useState('');
  const [anoBusca, setAnoBusca] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [successNote, setSuccessNote] = useState<PaymentNoteDto | null>(null);
  /** Vínculo rápido preenchido no cadastro da NP (empenho/PF/valor). */
  const [pendingVinculo, setPendingVinculo] = useState<import('./NotaForm').VinculoRapido | null>(null);
  const [vinculoPrefill, setVinculoPrefill] = useState<{
    numeroNp: number;
    anoNp: number;
    numeroEmpenho?: number;
    anoEmpenho?: number;
    numeroPF?: number;
    anoPF?: number;
    valor?: number;
  } | null>(null);

  const fetchPage = useCallback(
    async (page: number, size: number) => {
      const result = await getAllNp(page, size);
      if (!result.data) return result;
      const termo = filtro.trim().toLowerCase();
      const content = termo
        ? result.data.content.filter(
            (np) =>
              String(np.numeroNp).includes(termo) ||
              (np.empresa?.nome ?? '').toLowerCase().includes(termo)
          )
        : result.data.content;
      return { data: { ...result.data, content }, errorMessage: null };
    },
    [filtro]
  );

  const {
    data,
    pageNumber,
    totalPages,
    totalElements,
    loading,
    error,
    goToPage,
    refresh,
  } = useListPage<PaymentNoteDto>(fetchPage, 50);

  const { mode, record, isOpen, openNovo, openEditar, openVer, fechar } =
    useDrawerRoute<PaymentNoteDto>();

  // ── Exclusão com dry-run de dependências (cascata: vínculos → NP → itens/impostos) ──
  const [excluindo, setExcluindo] = useState<PaymentNoteDto | null>(null);
  const [impacto, setImpacto] = useState<DeleteImpact | null>(null);
  const [excluindoLoading, setExcluindoLoading] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  const handleExcluir = useCallback(async (row: PaymentNoteDto) => {
    if (row.id == null) return;
    setExcluindo(row);
    setImpacto(null);
    setErroExclusao(null);
    const result = await getImpactoNp(row.id);
    if (result.data) {
      setImpacto(result.data);
    } else {
      setErroExclusao(result.errorMessage ?? 'Erro ao verificar dependências.');
    }
  }, []);

  const confirmarExclusao = useCallback(async () => {
    if (!excluindo?.id) return;
    setExcluindoLoading(true);
    setErroExclusao(null);
    const result = await deleteNp(excluindo.id, true);
    setExcluindoLoading(false);
    if (result.status === 200 || result.status === 204) {
      toastSuccess(`Nota nº ${excluindo.numeroNp} excluída.`);
      setExcluindo(null);
      setImpacto(null);
      // A contagem de A_PAGAR pode mudar → atualiza badge da sidebar e card do Início
      window.dispatchEvent(new Event(NP_STATUS_CHANGED_EVENT));
      void refresh();
    } else {
      setErroExclusao(result.errorMessage ?? 'Erro ao excluir nota.');
    }
  }, [excluindo, refresh, toastSuccess]);

  const abrirNota = useCallback(
    async (numeroNp: number, ano: number) => {
      setBuscando(true);
      const result = await findNpByNumeroEAno(numeroNp, ano);
      setBuscando(false);
      if (result.data) {
        openVer(result.data);
      } else {
        toastError(result.errorMessage ?? 'Nota não encontrada.');
      }
    },
    [openVer, toastError]
  );

  // Deep link (D-13): /notas?abrir=nº-ano
  useEffect(() => {
    const abrir = searchParams.get('abrir');
    if (!abrir) return;
    const [numero, ano] = abrir.split('-').map((parte) => parseInt(parte, 10));
    if (numero && ano) {
      void abrirNota(numero, ano);
    }
    setSearchParams({}, { replace: true });
  }, [abrirNota, searchParams, setSearchParams]);

  const handleBuscar = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      const numero = parseInt(numeroBusca, 10);
      const ano = parseInt(anoBusca, 10);
      if (!numero || !ano) {
        toastError('Informe Nº NP e Ano.');
        return;
      }
      void abrirNota(numero, ano);
    },
    [abrirNota, anoBusca, numeroBusca, toastError]
  );

  const columns = [
    { key: 'numeroNp', label: 'Nº NP', render: (row: PaymentNoteDto) => <span className="font-mono">{row.numeroNp}</span> },
    { key: 'dataLiquidacao', label: 'Data Liq.', render: (row: PaymentNoteDto) => formatDate(row.dataLiquidacao) },
    { key: 'empresa', label: 'Empresa', render: (row: PaymentNoteDto) => row.empresa?.nome ?? '—' },
    {
      key: 'valor',
      label: 'Valor Total',
      numeric: true,
      render: (row: PaymentNoteDto) =>
        formatCurrency(row.value ?? (row.items ?? []).reduce((soma, item) => soma + (item.value ?? 0), 0)),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: PaymentNoteDto) => (
        <div className="space-y-0.5">
          <PaymentStatusBadgeV2 status={row.status} />
          {row.status === 'PAGA' && row.datePayment && (
            <div className="text-xs text-ui-muted">pago em {formatDate(row.datePayment)}</div>
          )}
        </div>
      ),
    },
    {
      key: 'itens',
      label: 'Itens',
      render: (row: PaymentNoteDto) => `${row.items?.length ?? 0} item(s)`,
    },
    {
      key: 'acoes',
      label: 'Ações',
      stickyRight: true,
      render: (row: PaymentNoteDto) => (
        <div className="flex items-center gap-1">
          <ActionIcon
            label={`Editar nota ${row.numeroNp ?? ''}`}
            onClick={() => openEditar(row)}
            svg={EditIcon}
          />
          <ActionIcon
            label={`Excluir nota ${row.numeroNp ?? ''}`}
            onClick={() => void handleExcluir(row)}
            svg={DeleteIcon}
            variant="danger"
          />
        </div>
      ),
      className: 'w-[110px] shrink-0',
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notas de Pagamento"
        description="Consulta de notas, itens e tributação"
        actions={
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => { setSuccessNote(null); setPendingVinculo(null); openNovo(); }}>
              + Nova Nota
            </Button>
            <Button variant="secondary" onClick={refresh} disabled={loading}>Atualizar</Button>
          </div>
        }
      />

      {successNote && (
        <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-ui-success">
              ✔ Nota de Pagamento nº {successNote.numeroNp} cadastrada com sucesso (sem vínculo)!
            </p>
            <p className="text-xs text-ui-muted">
              O vínculo é um passo à parte: vincule esta nota a um empeho depois, na tela de Vínculos.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="primary"
              onClick={() =>
                setVinculoPrefill({
                  numeroNp: successNote.numeroNp,
                  anoNp: extractNpYear(successNote.dataLiquidacao),
                  numeroEmpenho: pendingVinculo?.numeroEmpenho,
                  anoEmpenho: pendingVinculo?.anoEmpenho,
                  numeroPF: pendingVinculo?.numeroPF,
                  anoPF: pendingVinculo?.anoPF,
                  valor: pendingVinculo?.valor,
                })
              }
            >
              Vincular esta NP agora
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setSuccessNote(null);
                setPendingVinculo(null);
              }}
            >
              Depois
            </Button>
          </div>
        </Card>
      )}

      <form onSubmit={handleBuscar} className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs text-ui-muted">
          Nº NP
          <input
            aria-label="Nº NP"
            inputMode="numeric"
            value={numeroBusca}
            onChange={(e) => setNumeroBusca(e.target.value.replace(/\D/g, ''))}
            placeholder="2024001"
            className="rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-ui-muted">
          Ano
          <input
            aria-label="Ano"
            inputMode="numeric"
            value={anoBusca}
            onChange={(e) => setAnoBusca(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="2024"
            className="rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
          />
        </label>
        <Button type="submit" variant="primary" loading={buscando}>Buscar</Button>
        <span className="pb-2 text-xs text-ui-muted">Busca exata pelo servidor (Nº + Ano).</span>
      </form>

      <input
        type="text"
        aria-label="Filtrar notas nesta página"
        placeholder="Filtrar nesta página (nº NP ou empresa)..."
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
        className="w-full rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
      />

      {error && <Alert variant="danger">{error}</Alert>}

      {!loading && data.length === 0 && (
        <EmptyState
          title="Nenhuma nota encontrada"
          hint={error || 'Não há notas de pagamento cadastradas.'}
        />
      )}

      {data.length > 0 && (
        <>
          <DataTable columns={columns} data={data} density="comfortable" onRowClick={openVer} />
          <Pagination
            pageNumber={pageNumber}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={goToPage}
            loading={loading}
          />
        </>
      )}

      {isOpen && mode === 'ver' && record && (
        <NotaViewDrawer
          isOpen={isOpen}
          record={record}
          onClose={fechar}
          onEditar={() => record && openEditar(record)}
        />
      )}

      {isOpen && (mode === 'novo' || mode === 'editar') && (
        <NotaForm
          key={mode === 'editar' ? `editar-${record?.id ?? record?.numeroNp}` : 'novo'}
          isOpen={isOpen}
          mode={mode}
          record={mode === 'editar' ? record : null}
          onClose={fechar}
          onSuccess={(saved, savedMode, vinculo) => {
            fechar();
            // NP criada/atualizada pode mudar o status → atualiza badge A_PAGAR da sidebar
            window.dispatchEvent(new Event(NP_STATUS_CHANGED_EVENT));
            if (savedMode === 'novo') {
              setSuccessNote(saved);
              setPendingVinculo(vinculo ?? null);
            } else {
              void refresh();
            }
          }}
        />
      )}

      {vinculoPrefill && (
        <VinculoDrawer
          isOpen
          mode="novo"
          record={null}
          prefill={vinculoPrefill}
          onClose={() => setVinculoPrefill(null)}
          onSuccess={() => {
            setVinculoPrefill(null);
            void refresh();
          }}
        />
      )}

      <DeleteImpactDialog
        isOpen={excluindo !== null}
        onClose={() => { setExcluindo(null); setImpacto(null); setErroExclusao(null); }}
        onConfirm={() => void confirmarExclusao()}
        loading={excluindoLoading}
        impacto={impacto}
        titulo={`Excluir nota nº ${excluindo?.numeroNp ?? ''}`}
        allowCascade
        erro={erroExclusao}
      />
    </div>
  );
}
