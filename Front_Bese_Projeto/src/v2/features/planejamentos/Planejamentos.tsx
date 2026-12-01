import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Alert } from '../../components/Alert';
import { useListPage } from '../../hooks/useListPage';
import { useDrawerRoute } from '../../hooks/useDrawerRoute';
import { ActionIcon, EditIcon, DeleteIcon } from '../../components/ActionIcon';
import { DeleteImpactDialog } from '../../components/DeleteImpactDialog';
import { PlanejamentoDrawer } from './PlanejamentoDrawer';
import type { FinancialPlanningDto } from '../../../types';
import {
  getAllFinancialPlanning,
  findFinancialPlanningByNumber,
  getImpactoPlanejamento,
  deleteFinancialPlanning,
  type DeleteImpact,
} from '../../../services/api';
import { useToast } from '../../../contexts/ToastContext';

/** Tela de Planejamento Financeiro — padrão lista+drawer (§8.7). */
export default function Planejamentos() {
  const [termoBusca, setTermoBusca] = useState('');

  const fetchPage = useCallback(
    async (page: number, size: number) => {
      const result = await getAllFinancialPlanning(page, size);
      if (result.data) {
        const filtrado = termoBusca
          ? result.data.content.filter(
              (e: FinancialPlanningDto) =>
                String(e.numero ?? '').includes(termoBusca) ||
                (e.data ?? '').includes(termoBusca) ||
                String(e.vinculation ?? '').includes(termoBusca) ||
                String(e.origin ?? '').includes(termoBusca)
            )
          : result.data.content;
        return {
          data: { ...result.data, content: filtrado },
          errorMessage: null,
        };
      }
      return result;
    },
    [termoBusca]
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
  } = useListPage<FinancialPlanningDto>(fetchPage, 50);

  const { mode, record, isOpen, openNovo, openEditar, openVer, fechar } =
    useDrawerRoute<FinancialPlanningDto>();

  const [searchParams, setSearchParams] = useSearchParams();

  // Deep link da busca global: /v2/planejamentos?abrir=numero-ano
  useEffect(() => {
    const abrir = searchParams.get('abrir');
    if (!abrir) return;
    const [numero, ano] = abrir.split('-').map((p) => parseInt(p, 10));
    setSearchParams({}, { replace: true });
    if (!numero || !ano) return;
    void findFinancialPlanningByNumber(numero, ano).then((result) => {
      if (result.data) openVer(result.data);
    });
  }, [searchParams, setSearchParams, openVer]);

  const handleNovo = useCallback(() => openNovo(), [openNovo]);
  const handleVer = useCallback((item: FinancialPlanningDto) => openVer(item), [openVer]);

  // ── Exclusão com dry-run de dependências (cascata controlada: vínculos → PF) ──
  const [excluindo, setExcluindo] = useState<FinancialPlanningDto | null>(null);
  const [impacto, setImpacto] = useState<DeleteImpact | null>(null);
  const [excluindoLoading, setExcluindoLoading] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  const handleExcluir = useCallback(async (row: FinancialPlanningDto) => {
    if (row.id == null) return;
    setExcluindo(row);
    setImpacto(null);
    setErroExclusao(null);
    const result = await getImpactoPlanejamento(row.id);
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
    const result = await deleteFinancialPlanning(excluindo.id, true);
    setExcluindoLoading(false);
    if (result.status === 200 || result.status === 204) {
      setExcluindo(null);
      setImpacto(null);
      void refresh();
    } else {
      setErroExclusao(result.errorMessage ?? 'Erro ao excluir planejamento.');
    }
  }, [excluindo, refresh]);

  // Busca no servidor por Nº + Ano (acha em qualquer página)
  const { error: toastError } = useToast();
  const [numeroBusca, setNumeroBusca] = useState('');
  const [anoBusca, setAnoBusca] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [pfBuscado, setPfBuscado] = useState<FinancialPlanningDto | null>(null);

  const buscarPF = useCallback(async () => {
    const numero = parseInt(numeroBusca, 10);
    const ano = parseInt(anoBusca, 10);
    if (!numero || !ano) {
      toastError('Informe Nº do planejamento e Ano.');
      return;
    }
    setBuscando(true);
    setPfBuscado(null);
    const result = await findFinancialPlanningByNumber(numero, ano);
    setBuscando(false);
    if (result.data) {
      setPfBuscado(result.data);
    } else {
      toastError(result.errorMessage ?? 'Planejamento não encontrado.');
    }
  }, [numeroBusca, anoBusca, toastError]);

  const handleLimparBusca = useCallback(() => {
    setNumeroBusca('');
    setAnoBusca('');
    setPfBuscado(null);
  }, []);

  const exibidos = pfBuscado ? [pfBuscado] : data;

  const columns = [
    {
      key: 'numero',
      label: 'Nº',
      numeric: true,
      className: 'w-[60px] shrink-0 font-mono text-[14px]',
      render: (row: FinancialPlanningDto) => (row.numero != null ? String(row.numero) : '—'),
    },
    {
      key: 'data',
      label: 'Data',
      className: 'w-[110px] shrink-0',
      render: (row: FinancialPlanningDto) => row.data ?? '—',
    },
    {
      key: 'vinculacao',
      label: 'Vinculação',
      numeric: true,
      className: 'w-[100px] shrink-0 font-mono text-[14px]',
      render: (row: FinancialPlanningDto) => (row.vinculation != null ? String(row.vinculation) : '—'),
    },
    {
      key: 'origem',
      label: 'Origem',
      numeric: true,
      className: 'w-[100px] shrink-0 font-mono text-[14px]',
      render: (row: FinancialPlanningDto) => (row.origin != null ? String(row.origin) : '—'),
    },
    {
      key: 'acoes',
      label: 'Ações',
      stickyRight: true,
      render: (row: FinancialPlanningDto) => (
        <div className="flex items-center gap-1">
          <ActionIcon
            label={`Editar planejamento ${row.numero ?? ''}`}
            onClick={() => openEditar(row)}
            svg={EditIcon}
          />
          <ActionIcon
            label={`Excluir planejamento ${row.numero ?? ''}`}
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
      {error && <Alert variant="danger">{error}</Alert>}

      <PageHeader
        title="Planejamento Financeiro"
        description="Cadastro e busca de planejamentos financeiros"
        actions={
          <Button variant="primary" onClick={handleNovo} disabled={loading}>
            + Novo Planejamento
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void buscarPF();
          }}
          className="flex flex-wrap items-end gap-2"
        >
          <label className="flex flex-col gap-1 text-xs text-ui-muted">
            Nº Planejamento
            <input
              aria-label="Buscar planejamento por número"
              inputMode="numeric"
              value={numeroBusca}
              onChange={(e) => setNumeroBusca(e.target.value.replace(/\D/g, ''))}
              placeholder="10"
              className="w-28 rounded-ui-md px-3 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-ui-muted">
            Ano
            <input
              aria-label="Ano do planejamento"
              inputMode="numeric"
              value={anoBusca}
              onChange={(e) => setAnoBusca(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="2026"
              className="w-24 rounded-ui-md px-3 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
            />
          </label>
          <Button type="submit" variant="secondary" loading={buscando}>
            Buscar
          </Button>
          {pfBuscado && (
            <Button type="button" variant="ghost" onClick={handleLimparBusca}>
              Limpar busca
            </Button>
          )}
          <span className="pb-2 text-xs text-ui-muted">Busca no servidor (qualquer página).</span>
        </form>
        <input
          type="text"
          aria-label="Filtrar nesta página"
          placeholder="Filtrar nesta página (número, data, vinculação, origem)..."
          value={termoBusca}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setTermoBusca(e.target.value)
          }
          className="w-full sm:w-72 rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
        />
      </div>

      {loading && !pfBuscado && (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
        </div>
      )}

      {!loading && exibidos.length === 0 && !error && !pfBuscado && (
        <EmptyState
          title="Nenhum planejamento encontrado"
          hint="Não há planejamentos financeiros cadastrados. Use o botão acima para cadastrar um novo."
          actionLabel="+ Novo planejamento"
          onAction={handleNovo}
        />
      )}

      {exibidos.length > 0 && (
        <>
          <DataTable
            columns={columns}
            data={exibidos}
            density="comfortable"
            onRowClick={handleVer}
            className="w-fit max-w-full"
          />
          {!pfBuscado && (
            <Pagination
              pageNumber={pageNumber}
              totalPages={totalPages}
              totalElements={totalElements}
              onPageChange={goToPage}
              loading={loading}
            />
          )}
        </>
      )}

      {isOpen && (
        <PlanejamentoDrawer
          isOpen={isOpen}
          mode={mode as 'novo' | 'editar' | 'ver'}
          record={record}
          onClose={fechar}
          onSuccess={refresh}
          onEditar={record ? () => openEditar(record) : undefined}
        />
      )}

      <DeleteImpactDialog
        isOpen={excluindo !== null}
        onClose={() => { setExcluindo(null); setImpacto(null); setErroExclusao(null); }}
        onConfirm={() => void confirmarExclusao()}
        loading={excluindoLoading}
        impacto={impacto}
        titulo={`Excluir planejamento nº ${excluindo?.numero ?? ''}`}
        allowCascade
        erro={erroExclusao}
      />
    </div>
  );
}
