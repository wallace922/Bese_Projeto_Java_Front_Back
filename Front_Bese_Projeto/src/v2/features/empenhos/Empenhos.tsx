import { useState, useCallback } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { useListPage } from '../../hooks/useListPage';
import { useDrawerRoute } from '../../hooks/useDrawerRoute';
import { EmpenhoDrawer } from './EmpenhoDrawer';
import type { EmpenhoDto } from '../../../types';
import { getAllEmpenho } from '../../../services/api';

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
                e.numero.toString().includes(termoBusca) ||
                e.ano.toString().includes(termoBusca) ||
                (e.internalPlan ?? '').toLowerCase().includes(termoBusca.toLowerCase()) ||
                e.nature.toString().includes(termoBusca)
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

  const { mode, record, isOpen, openNovo, openVer, fechar } =
    useDrawerRoute<EmpenhoDto>();

  const handleNovo = useCallback(() => openNovo(), [openNovo]);
  const handleVer = useCallback((item: EmpenhoDto) => openVer(item), [openVer]);

  const columns = [
    { key: 'numero', label: 'Nº', render: (row: EmpenhoDto) => row.numero.toString() },
    { key: 'ano', label: 'Ano', render: (row: EmpenhoDto) => row.ano.toString() },
    { key: 'planoInterno', label: 'Plano Interno', render: (row: EmpenhoDto) => row.internalPlan ?? '—' },
    { key: 'natureza', label: 'Natureza', render: (row: EmpenhoDto) => row.nature.toString() },
    {
      key: 'fonteOrigem',
      label: 'Fonte Origem',
      render: (row: EmpenhoDto) => (row.fontDeOrigin ? row.fontDeOrigin.toString() : '—'),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Empenhos"
        description="Cadastro e busca de empenhos (número + ano)"
        actions={
          <Button variant="primary" onClick={handleNovo} disabled={loading}>
            + Novo
          </Button>
        }
      />

      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Filtrar nesta página (número, ano, plano interno, natureza)..."
          value={termoBusca}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setTermoBusca(e.target.value)
          }
          className="w-full rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
        />
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-ui-lg border border-ui-danger bg-ui-danger-soft p-5 text-center shadow-ui-sm">
          <p className="text-[15px] font-bold text-ui-danger">
            Erro ao carregar empenhos
          </p>
          <p className="mt-1 text-[13px] text-ui-danger">{error}</p>
          <button
            onClick={refresh}
            className="mt-3 rounded-ui-md border border-ui-danger px-3.5 py-2 text-[13px] font-medium text-ui-danger transition-colors hover:bg-ui-danger/10"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!loading && data.length === 0 && !error && (
        <EmptyState
          title="Nenhum empenho encontrado"
          hint='Não há empenhos cadastrados.'
          actionLabel="+ Novo empenho"
          onAction={handleNovo}
        />
      )}

      {!loading && data.length > 0 && (
        <>
          <DataTable
            columns={columns}
            data={data}
            density="comfortable"
            onRowClick={handleVer}
          />
          <Pagination
            pageNumber={pageNumber}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={goToPage}
            loading={loading}
          />
        </>
      )}

      {isOpen && record && (
        <EmpenhoDrawer
          isOpen={isOpen}
          mode={mode as 'novo' | 'editar' | 'ver'}
          record={record}
          onClose={fechar}
          onSuccess={refresh}
        />
      )}
    </div>
  );
}
