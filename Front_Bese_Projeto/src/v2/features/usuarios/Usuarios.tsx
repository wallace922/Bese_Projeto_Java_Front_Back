import { useCallback, useState } from 'react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { useDrawerRoute } from '../../hooks/useDrawerRoute';
import { useListPage } from '../../hooks/useListPage';
import { useToast } from '../../../contexts/ToastContext';
import {
  deleteUser,
  getAllUsers,
  getUserByCpf,
} from '../../../services/api';
import type { Role, UserDto } from '../../../types';
import { maskCpf } from '../../../lib/utils';
import UsuarioDrawer from './UsuarioDrawer';

/** Tela de Usuários (ADMIN) — padrão lista+drawer (§8.10). */
export default function Usuarios() {
  const { success, error: toastError } = useToast();
  const [termoCPF, setTermoCPF] = useState('');
  const [usuarioBuscado, setUsuarioBuscado] = useState<UserDto | null>(null);
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [excluindo, setExcluindo] = useState<UserDto | null>(null);
  const [excluindoLoading, setExcluindoLoading] = useState(false);

  const fetchPage = useCallback(async (page: number, size: number) => getAllUsers(page, size), []);
  const {
    data,
    pageNumber,
    totalPages,
    totalElements,
    loading,
    error,
    goToPage,
    refresh,
  } = useListPage<UserDto>(fetchPage, 10);

  const { mode, record, isOpen, openNovo, openEditar, fechar } = useDrawerRoute<UserDto>();
  const exibidos = usuarioBuscado ? [usuarioBuscado] : data;

  const handleBuscar = useCallback(async () => {
    const digitos = termoCPF.replace(/\D/g, '');
    if (digitos.length !== 11) {
      setErroBusca('Informe os 11 dígitos do CPF.');
      return;
    }
    setBuscando(true);
    setErroBusca(null);
    setUsuarioBuscado(null);
    const result = await getUserByCpf(digitos);
    setBuscando(false);
    if (result.data) {
      setUsuarioBuscado(result.data);
    } else {
      setErroBusca(result.errorMessage ?? 'Usuário não encontrado.');
      toastError(result.errorMessage ?? 'Usuário não encontrado.');
    }
  }, [termoCPF, toastError]);

  const handleLimparBusca = useCallback(() => {
    setTermoCPF('');
    setUsuarioBuscado(null);
    setErroBusca(null);
  }, []);

  const handleExcluir = useCallback(async () => {
    if (!excluindo) return;
    setExcluindoLoading(true);
    const result = await deleteUser(excluindo.id);
    setExcluindoLoading(false);
    setExcluindo(null);
    if (result.status === 200 || result.status === 204) {
      success(`Usuário "${excluindo.name}" removido com sucesso.`);
      if (usuarioBuscado?.id === excluindo.id) handleLimparBusca();
      refresh();
    } else {
      toastError(result.errorMessage ?? 'Erro ao remover usuário.');
    }
  }, [excluindo, handleLimparBusca, refresh, success, toastError, usuarioBuscado]);

  const roleBadge = (role: Role) => (
    <span
      className={`text-xs font-bold uppercase px-2 py-0.5 rounded border ${
        role === 'ADMIN'
          ? 'border-ui-warning text-ui-warning bg-ui-warning-soft'
          : 'border-ui-info text-ui-info bg-ui-info-soft'
      }`}
    >
      {role}
    </span>
  );

  const columns = [
    { key: 'id', label: 'ID', render: (row: UserDto) => row.id },
    { key: 'name', label: 'Nome', render: (row: UserDto) => row.name },
    { key: 'cpf', label: 'CPF', render: (row: UserDto) => <span className="font-mono">{maskCpf(row.cpf)}</span> },
    { key: 'role', label: 'Perfil', render: (row: UserDto) => roleBadge(row.role) },
    {
      key: 'acoes',
      label: 'Ações',
      render: (row: UserDto) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              openEditar(row);
            }}
          >
            Editar
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setExcluindo(row);
            }}
          >
            Excluir
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Usuários"
        description="Gerenciamento de usuários e perfis de acesso"
        actions={
          <Button variant="primary" onClick={openNovo} disabled={loading}>
            + Novo usuário
          </Button>
        }
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleBuscar();
        }}
        className="flex flex-wrap gap-2"
      >
        <input
          type="text"
          inputMode="numeric"
          aria-label="Buscar usuário por CPF"
          placeholder="Buscar por CPF (11 dígitos)..."
          value={termoCPF}
          onChange={(e) => setTermoCPF(e.target.value.replace(/\D/g, '').slice(0, 11))}
          className="flex-1 min-w-56 rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
        />
        <Button type="submit" variant="secondary" loading={buscando}>
          Buscar
        </Button>
        {usuarioBuscado && (
          <Button type="button" variant="ghost" onClick={handleLimparBusca}>
            Limpar busca
          </Button>
        )}
      </form>

      {erroBusca && <Alert variant="danger">{erroBusca}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}

      {!loading && exibidos.length === 0 && (
        <EmptyState
          title="Nenhum usuário encontrado"
          hint={erroBusca || error || 'Não há usuários cadastrados.'}
          actionLabel="+ Novo usuário"
          onAction={openNovo}
        />
      )}

      {exibidos.length > 0 && (
        <>
          <DataTable
            columns={columns}
            data={exibidos}
            density="comfortable"
            onRowClick={openEditar}
          />
          {!usuarioBuscado && (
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
        <UsuarioDrawer
          isOpen={isOpen}
          mode={mode as 'novo' | 'editar'}
          record={record}
          onClose={fechar}
          onSuccess={refresh}
        />
      )}

      <ConfirmDialog
        isOpen={excluindo !== null}
        onClose={() => setExcluindo(null)}
        onConfirm={() => void handleExcluir()}
        title="Excluir usuário"
        message={`Deseja realmente excluir o usuário "${excluindo?.name ?? ''}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={excluindoLoading}
      />
    </div>
  );
}
