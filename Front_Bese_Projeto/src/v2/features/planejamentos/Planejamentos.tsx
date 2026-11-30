import { useState, useCallback } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { useListPage } from '../../hooks/useListPage';
import { useDrawerRoute } from '../../hooks/useDrawerRoute';
import { PlanejamentoDrawer } from './PlanejamentoDrawer';
import type { FinancialPlanningDto } from '../../../types';
import { getAllFinancialPlanning } from '../../../services/api';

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
                e.numero.toString().includes(termoBusca) ||
                e.data.includes(termoBusca) ||
                e.vinculation.toString().includes(termoBusca) ||
                e.origin.toString().includes(termoBusca)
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

  const { mode, record, isOpen, openNovo, openVer, fechar } =
    useDrawerRoute<FinancialPlanningDto>();

  const handleNovo = useCallback(() => openNovo(), [openNovo]);
  const handleVer = useCallback((item: FinancialPlanningDto) => openVer(item), [openVer]);

  const columns = [
    { key: 'numero', label: 'Nº', render: (row: FinancialPlanningDto) => row.numero.toString() },
    { key: 'data', label: 'Data', render: (row: FinancialPlanningDto) => row.data },
    {
      key: 'vinculacao',
      label: 'Vinculação',
      render: (row: FinancialPlanningDto) => row.vinculation.toString(),
    },
    { key: 'origem', label: 'Origem', render: (row: FinancialPlanningDto) => row.origin.toString() },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Planejamento Financeiro"
        description="Cadastro e busca de planejamentos financeiros"
        actions={
          <Button variant="primary" onClick={handleNovo} disabled={loading}>
            + Novo
          </Button>
        }
      />

      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Filtrar nesta página (número, data, vinculação, origem)..."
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

      {!loading && data.length === 0 && (
        <EmptyState
          title="Nenhum planejamento encontrado"
          hint={error || 'Não há planejamentos cadastrados.'}
          actionLabel="+ Novo planejamento"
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
        <PlanejamentoDrawer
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
