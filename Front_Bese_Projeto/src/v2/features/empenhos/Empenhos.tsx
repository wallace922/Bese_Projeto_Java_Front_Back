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
import { EmpenhoDrawer } from './EmpenhoDrawer';
import type { EmpenhoDto } from '../../../types';
import {
  getAllEmpenho,
  findEmpenhoByNumeroEAno,
  getImpactoEmpenho,
  deleteEmpenho,
  type DeleteImpact,
} from '../../../services/api';
import { useToast } from '../../../contexts/ToastContext';

/** Tela de Empenhos — padrão lista+drawer (§8.6). */
export default function Empenhos() {
  const [termoBusca, setTermoBusca] = useState('');

  const fetchPage = useCallback(
    async (page: number, size: number) => {
      const result = await getAllEmpenho(page, size);
      if (result.data) {
        const filtrado = termoBusca
          ? result.data.content.filter(
              (e: EmpenhoDto) =>
                String(e.numero ?? '').includes(termoBusca) ||
                String(e.ano ?? '').includes(termoBusca) ||
                (e.internalPlan ?? '').toLowerCase().includes(termoBusca.toLowerCase()) ||
                String(e.nature ?? '').includes(termoBusca)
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
  } = useListPage<EmpenhoDto>(fetchPage, 50);

  const { mode, record, isOpen, openNovo, openEditar, openVer, fechar } =
    useDrawerRoute<EmpenhoDto>();

  const [searchParams, setSearchParams] = useSearchParams();

  // Deep link da busca global: /v2/empenhos?abrir=numero-ano
  useEffect(() => {
    const abrir = searchParams.get('abrir');
    if (!abrir) return;
    const [numero, ano] = abrir.split('-').map((p) => parseInt(p, 10));
    setSearchParams({}, { replace: true });
    if (!numero || !ano) return;
    void findEmpenhoByNumeroEAno(numero, ano).then((result) => {
      if (result.data) openVer(result.data);
    });
  }, [searchParams, setSearchParams, openVer]);

  const handleNovo = useCallback(() => openNovo(), [openNovo]);
  const handleVer = useCallback((item: EmpenhoDto) => openVer(item), [openVer]);

  // ── Exclusão com dry-run de dependências (cascata controlada: vínculos → empeho) ──
  const [excluindo, setExcluindo] = useState<EmpenhoDto | null>(null);
  const [impacto, setImpacto] = useState<DeleteImpact | null>(null);
  const [excluindoLoading, setExcluindoLoading] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  const handleExcluir = useCallback(async (row: EmpenhoDto) => {
    if (row.id == null) return;
    setExcluindo(row);
    setImpacto(null);
    setErroExclusao(null);
    const result = await getImpactoEmpenho(row.id);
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
    const result = await deleteEmpenho(excluindo.id, true);
    setExcluindoLoading(false);
    if (result.status === 200 || result.status === 204) {
      setExcluindo(null);
      setImpacto(null);
      void refresh();
    } else {
      setErroExclusao(result.errorMessage ?? 'Erro ao excluir empeho.');
    }
  }, [excluindo, refresh]);

  // Busca no servidor por Nº + Ano (acha em qualquer página)
  const { error: toastError } = useToast();
  const [numeroBusca, setNumeroBusca] = useState('');
  const [anoBusca, setAnoBusca] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [empenhoBuscado, setEmpenhoBuscado] = useState<EmpenhoDto | null>(null);

  const buscarEmpenho = useCallback(async () => {
    const numero = parseInt(numeroBusca, 10);
    const ano = parseInt(anoBusca, 10);
    if (!numero || !ano) {
      toastError('Informe Nº do empenho e Ano.');
      return;
    }
    setBuscando(true);
    setEmpenhoBuscado(null);
    const result = await findEmpenhoByNumeroEAno(numero, ano);
    setBuscando(false);
    if (result.data) {
      setEmpenhoBuscado(result.data);
    } else {
      toastError(result.errorMessage ?? 'Empenho não encontrado.');
    }
  }, [numeroBusca, anoBusca, toastError]);

  const handleLimparBusca = useCallback(() => {
    setNumeroBusca('');
    setAnoBusca('');
    setEmpenhoBuscado(null);
  }, []);

  const exibidos = empenhoBuscado ? [empenhoBuscado] : data;

  const columns = [
    {
      key: 'numero',
      label: 'Nº',
      numeric: true,
      className: 'w-[60px] shrink-0 font-mono text-[14px]',
      render: (row: EmpenhoDto) => (row.numero != null ? String(row.numero) : '—'),
    },
    {
      key: 'ano',
      label: 'Ano',
      numeric: true,
      className: 'w-[60px] shrink-0 font-mono text-[14px]',
      render: (row: EmpenhoDto) => (row.ano != null ? String(row.ano) : '—'),
    },
    {
      key: 'planoInterno',
      label: 'Plano Interno',
      render: (row: EmpenhoDto) => row.internalPlan ?? '—',
      className: 'w-[120px] shrink-0',
    },
    {
      key: 'natureza',
      label: 'Natureza',
      numeric: true,
      render: (row: EmpenhoDto) => (row.nature != null ? String(row.nature) : '—'),
    },
    {
      key: 'fonteOrigem',
      label: 'Fonte Origem',
      numeric: true,
      render: (row: EmpenhoDto) => (row.fontDeOrigin != null ? String(row.fontDeOrigin) : '—'),
    },
    {
      key: 'acoes',
      label: 'Ações',
      stickyRight: true,
      render: (row: EmpenhoDto) => (
        <div className="flex items-center gap-1">
          <ActionIcon
            label={`Editar empenho ${row.numero ?? ''}/${row.ano ?? ''}`}
            onClick={() => openEditar(row)}
            svg={EditIcon}
          />
          <ActionIcon
            label={`Excluir empenho ${row.numero ?? ''}/${row.ano ?? ''}`}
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
        title="Empenhos"
        description="Cadastro e busca de empenhos (número + ano)"
        actions={
          <Button variant="primary" onClick={handleNovo} disabled={loading}>
            + Novo Empenho
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void buscarEmpenho();
          }}
          className="flex flex-wrap items-end gap-2"
        >
          <label className="flex flex-col gap-1 text-xs text-ui-muted">
            Nº Empenho
            <input
              aria-label="Buscar empenho por número"
              inputMode="numeric"
              value={numeroBusca}
              onChange={(e) => setNumeroBusca(e.target.value.replace(/\D/g, ''))}
              placeholder="45"
              className="w-28 rounded-ui-md px-3 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-ui-muted">
            Ano
            <input
              aria-label="Ano do empenho"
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
          {empenhoBuscado && (
            <Button type="button" variant="ghost" onClick={handleLimparBusca}>
              Limpar busca
            </Button>
          )}
          <span className="pb-2 text-xs text-ui-muted">Busca no servidor (qualquer página).</span>
        </form>
        <input
          type="text"
          aria-label="Filtrar nesta página"
          placeholder="Filtrar nesta página (número, ano, plano interno, natureza)..."
          value={termoBusca}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setTermoBusca(e.target.value)
          }
          className="w-full sm:w-72 rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
        />
      </div>

      {loading && !empenhoBuscado && (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
        </div>
      )}

      {!loading && exibidos.length === 0 && !error && !empenhoBuscado && (
        <EmptyState
          title="Nenhum empenho encontrado"
          hint="Não há empenhos cadastrados. Use o botão acima para cadastrar um novo."
          actionLabel="+ Novo empenho"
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
          {!empenhoBuscado && (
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
        <EmpenhoDrawer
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
        titulo={`Excluir empenho ${excluindo?.numero ?? ''}/${excluindo?.ano ?? ''}`}
        allowCascade
        erro={erroExclusao}
      />
    </div>
  );
}
