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
import { PlanejamentoDrawer } from './PlanejamentoDrawer';
import type { FinancialPlanningDto } from '../../../types';
import { getAllFinancialPlanning, findFinancialPlanningByNumber } from '../../../services/api';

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

  const { mode, record, isOpen, openNovo, openVer, fechar } =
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
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
        </div>
      )}

      {!loading && data.length === 0 && !error && (
        <EmptyState
          title="Nenhum planejamento encontrado"
          hint="Não há planejamentos financeiros cadastrados. Use o botão acima para cadastrar um novo."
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
            className="w-fit max-w-full"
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

      {isOpen && (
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
