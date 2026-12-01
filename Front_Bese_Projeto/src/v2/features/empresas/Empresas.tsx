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
import { EmpresaDrawer } from './EmpresaDrawer';
import type { EmpresaDto } from '../../../types';
import { getAllEmpresa, findEmpresaByCnpj, getImpactoEmpresa, deleteEmpresa, type DeleteImpact } from '../../../services/api';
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

  const { mode, record, isOpen, openNovo, openEditar, openVer, fechar } =
    useDrawerRoute<EmpresaDto>();

  const [searchParams, setSearchParams] = useSearchParams();

  // Busca no servidor por CNPJ (independente da página atual)
  const [cnpjBusca, setCnpjBusca] = useState('');
  const [empresaBuscada, setEmpresaBuscada] = useState<EmpresaDto | null>(null);
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);

  const buscarPorCnpj = useCallback(async (cnpjRaw: string) => {
    const digitos = cnpjRaw.replace(/\D/g, '');
    if (digitos.length !== 14) {
      setErroBusca('Informe os 14 dígitos do CNPJ.');
      return;
    }
    setBuscando(true);
    setErroBusca(null);
    setEmpresaBuscada(null);
    const result = await findEmpresaByCnpj(digitos);
    setBuscando(false);
    if (result.data) {
      setEmpresaBuscada(result.data);
    } else {
      setErroBusca(result.errorMessage ?? 'Empresa não encontrada para este CNPJ.');
    }
  }, []);

  // Deep link da busca global: /v2/empresas?busca=cnpj → busca no servidor
  useEffect(() => {
    const busca = searchParams.get('busca');
    if (!busca) return;
    setSearchParams({}, { replace: true });
    setCnpjBusca(busca);
    void buscarPorCnpj(busca);
  }, [searchParams, setSearchParams, buscarPorCnpj]);

  const handleLimparBusca = useCallback(() => {
    setCnpjBusca('');
    setEmpresaBuscada(null);
    setErroBusca(null);
  }, []);

  const exibidos = empresaBuscada ? [empresaBuscada] : data;

  const handleNovo = useCallback(() => openNovo(), [openNovo]);
  const handleVer = useCallback((item: EmpresaDto) => openVer(item), [openVer]);

  // ── Exclusão com dry-run de dependências (Empresa: conservador, sem cascata) ──
  const [excluindo, setExcluindo] = useState<EmpresaDto | null>(null);
  const [impacto, setImpacto] = useState<DeleteImpact | null>(null);
  const [excluindoLoading, setExcluindoLoading] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  const handleExcluir = useCallback(async (row: EmpresaDto) => {
    if (row.id == null) return;
    setExcluindo(row);
    setImpacto(null);
    setErroExclusao(null);
    const result = await getImpactoEmpresa(row.id);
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
    const result = await deleteEmpresa(excluindo.id);
    setExcluindoLoading(false);
    if (result.status === 200 || result.status === 204) {
      setExcluindo(null);
      setImpacto(null);
      void refresh();
    } else {
      // 400 = regra de negócio (empresa possui NPs/itens) — mantém o diálogo aberto com o erro
      setErroExclusao(result.errorMessage ?? 'Erro ao excluir empresa.');
    }
  }, [excluindo, refresh]);

  const columns = [
    {
      key: 'cnpj',
      label: 'CNPJ',
      render: (row: EmpresaDto) => formatCNPJ(row.cnpj ?? ''),
      className: 'w-[190px] shrink-0 font-mono text-[14px]',
    },
    { key: 'nome', label: 'Nome', render: (row: EmpresaDto) => row.nome ?? '—' },
    {
      key: 'acoes',
      label: 'Ações',
      stickyRight: true,
      render: (row: EmpresaDto) => (
        <div className="flex items-center gap-1">
          <ActionIcon
            label={`Editar empresa ${row.nome ?? row.cnpj}`}
            onClick={() => openEditar(row)}
            svg={EditIcon}
          />
          <ActionIcon
            label={`Excluir empresa ${row.nome ?? row.cnpj}`}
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
        title="Empresas"
        description="Cadastro e busca de empresas (CNPJ + Nome)"
        actions={
          <Button variant="primary" onClick={handleNovo} disabled={loading}>
            + Novo
          </Button>
        }
      />

      {/* Busca no servidor por CNPJ (acha em qualquer página) + filtro local da página */}
      <div className="flex flex-wrap gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void buscarPorCnpj(cnpjBusca);
          }}
          className="flex flex-wrap gap-2 flex-1 min-w-64"
        >
          <input
            type="text"
            inputMode="numeric"
            aria-label="Buscar empresa por CNPJ no servidor"
            placeholder="Buscar por CNPJ (14 dígitos) em todas as páginas..."
            value={cnpjBusca}
            onChange={(e) => setCnpjBusca(e.target.value.replace(/\D/g, '').slice(0, 14))}
            className="flex-1 min-w-56 rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
          />
          <Button type="submit" variant="secondary" loading={buscando}>
            Buscar
          </Button>
          {empresaBuscada && (
            <Button type="button" variant="ghost" onClick={handleLimparBusca}>
              Limpar busca
            </Button>
          )}
        </form>
        <input
          type="text"
          aria-label="Filtrar nesta página"
          placeholder="Filtrar nesta página (nome ou CNPJ)..."
          value={termoBusca}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setTermoBusca(e.target.value)
          }
          className="w-full sm:w-72 rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
        />
      </div>

      {erroBusca && <Alert variant="danger">{erroBusca}</Alert>}

      {/* Lista */}
      {loading && !empresaBuscada && (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
        </div>
      )}

      {!loading && exibidos.length === 0 && (
        <EmptyState
          title="Nenhuma empresa encontrada"
          hint={erroBusca || error || 'Não há empresas cadastradas.'}
          actionLabel="+ Nova empresa"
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
          {!empresaBuscada && (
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

      {/* Drawer de novo/editar/ver */}
      {isOpen && (
        <EmpresaDrawer
          isOpen={isOpen}
          mode={mode as 'novo' | 'editar' | 'ver'}
          record={record}
          onClose={fechar}
          onSuccess={refresh}
          onEditar={record ? () => openEditar(record) : undefined}
        />
      )}

      {/* Confirmação de exclusão com lista de dependências (dry-run) */}
      <DeleteImpactDialog
        isOpen={excluindo !== null}
        onClose={() => { setExcluindo(null); setImpacto(null); setErroExclusao(null); }}
        onConfirm={() => void confirmarExclusao()}
        loading={excluindoLoading}
        impacto={impacto}
        titulo={`Excluir empresa ${excluindo?.nome ?? ''}`}
        allowCascade={false}
        erro={erroExclusao}
      />
    </div>
  );
}
