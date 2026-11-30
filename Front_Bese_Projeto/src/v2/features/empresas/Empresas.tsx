import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { useListPage } from '../../hooks/useListPage';
import { useDrawerRoute } from '../../hooks/useDrawerRoute';
import { EmpresaDrawer } from './EmpresaDrawer';
import type { EmpresaDto } from '../../../types';
import { getAllEmpresa } from '../../../services/api';
import { formatCNPJ } from '../../../lib/utils';

/** Tela de Empresas — padrão lista+drawer (D-03, §8.5). */
export default function Empresas() {
  const [termoBusca, setTermoBusca] = useState('');

  const fetchPage = useCallback(
    async (page: number, size: number) => {
      const result = await getAllEmpresa(page, size);
      if (result.data) {
        // Filtro de texto é apenas "Filtrar nesta página" (cliente)
        const filtrado = termoBusca
          ? result.data.content.filter(
              (e: EmpresaDto) =>
                (e.nome ?? '').toLowerCase().includes(termoBusca.toLowerCase()) ||
                (e.cnpj ?? '').includes(termoBusca)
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
  } = useListPage<EmpresaDto>(fetchPage, 50);

  const { mode, record, isOpen, openNovo, openVer, fechar } =
    useDrawerRoute<EmpresaDto>();

  const [searchParams, setSearchParams] = useSearchParams();

  // Deep link da busca global: /v2/empresas?busca=cnpj → pré-preenche o filtro
  useEffect(() => {
    const busca = searchParams.get('busca');
    if (!busca) return;
    setTermoBusca(busca);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleNovo = useCallback(() => openNovo(), [openNovo]);
  const handleVer = useCallback((item: EmpresaDto) => openVer(item), [openVer]);

  const columns = [
    {
      key: 'cnpj',
      label: 'CNPJ',
      render: (row: EmpresaDto) => formatCNPJ(row.cnpj ?? ''),
      className: 'w-[190px] shrink-0 font-mono text-[14px]',
    },
    { key: 'nome', label: 'Nome', render: (row: EmpresaDto) => row.nome ?? '—' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Empresas"
        description="Cadastro e busca de empresas (CNPJ + Nome)"
        actions={
          <Button variant="primary" onClick={handleNovo} disabled={loading}>
            + Novo
          </Button>
        }
      />

      {/* Barra de busca/filtro (cliente) */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Filtrar nesta página (nome ou CNPJ)..."
          value={termoBusca}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setTermoBusca(e.target.value)
          }
          className="w-full rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
        />
      </div>

      {/* Lista */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
        </div>
      )}

      {!loading && data.length === 0 && (
        <EmptyState
          title="Nenhuma empresa encontrada"
          hint={error || 'Não há empresas cadastradas.'}
          actionLabel="+ Nova empresa"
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

      {/* Drawer de novo/editar/ver */}
      {isOpen && (
        <EmpresaDrawer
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
