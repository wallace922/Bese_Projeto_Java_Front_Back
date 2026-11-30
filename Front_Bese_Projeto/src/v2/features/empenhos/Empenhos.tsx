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
import { EmpenhoDrawer } from './EmpenhoDrawer';
import type { EmpenhoDto } from '../../../types';
import { getAllEmpenho, findEmpenhoByNumeroEAno } from '../../../services/api';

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

  const { mode, record, isOpen, openNovo, openVer, fechar } =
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
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
        </div>
      )}

      {!loading && data.length === 0 && !error && (
        <EmptyState
          title="Nenhum empenho encontrado"
          hint="Não há empenhos cadastrados. Use o botão acima para cadastrar um novo."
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
