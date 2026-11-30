import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import { Badge } from '../../components/Badge';
import { IconButton } from '../../components/IconButton';
import {
  deleteUser,
  getAllUsers,
  getUserByCpf,
} from '../../../services/api';
import type { Role, UserDto } from '../../../types';
import { maskCpf } from '../../../lib/utils';
import UsuarioDrawer from './UsuarioDrawer';

const EditIcon = (
  <svg className="ui-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const DeleteIcon = (
  <svg className="ui-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

/** Badge de role com cor semântica. */
function RoleBadge({ role }: { role: Role }) {
  const variant: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' =
    role === 'ADMIN' ? 'warning' : 'info';
  return <Badge variant={variant}>{role}</Badge>;
}

/** Ícone de ação com aria-label. */
function ActionIcon({
  label,
  title,
  onClick,
  svg,
  variant = 'default',
}: {
  label: string;
  title?: string;
  onClick: () => void;
  svg: React.ReactNode;
  variant?: 'default' | 'danger';
}) {
  return (
    <IconButton
      ariaLabel={label}
      variant={variant}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="p-1.5 text-ui-muted hover:text-ui-text focus-visible:ring-2 focus-visible:ring-ui-ring"
      title={title}
    >
      {svg}
    </IconButton>
  );
}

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

  // Deep link da busca global: /v2/usuarios?cpf=xxxxxxxxxxx → busca automática
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const cpf = searchParams.get('cpf');
    if (!cpf) return;
    const digitos = cpf.replace(/\D/g, '').slice(0, 11);
    setSearchParams({}, { replace: true });
    if (digitos.length !== 11) return;
    setTermoCPF(digitos);
    setBuscando(true);
    void getUserByCpf(digitos).then((result) => {
      setBuscando(false);
      if (result.data) {
        setUsuarioBuscado(result.data);
        setErroBusca(null);
      } else {
        setErroBusca(result.errorMessage ?? 'Usuário não encontrado.');
      }
    });
  }, [searchParams, setSearchParams]);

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

  const handleEditar = (row: UserDto) => {
    openEditar(row);
  };

  const handleExcluirAcao = (row: UserDto) => {
    setExcluindo(row);
  };

  const columns = [
    {
      key: 'id',
      label: 'ID',
      numeric: true,
      className: 'w-[50px] shrink-0 font-mono text-[14px] text-right',
      render: (row: UserDto) => row.id,
    },
    {
      key: 'name',
      label: 'Nome',
      render: (row: UserDto) => row.name,
    },
    {
      key: 'cpf',
      label: 'CPF',
      className: 'w-[150px] shrink-0 font-mono text-[14px]',
      render: (row: UserDto) => <span>{maskCpf(row.cpf)}</span>,
    },
    {
      key: 'role',
      label: 'Perfil',
      render: (row: UserDto) => <RoleBadge role={row.role} />,
    },
    {
      key: 'acoes',
      label: 'Ações',
      stickyRight: true,
      className: 'w-[110px] shrink-0',
      render: (row: UserDto) => (
        <div className="flex items-center gap-1">
          <ActionIcon
            label="Editar usuário"
            onClick={() => handleEditar(row)}
            svg={EditIcon}
          />
          <ActionIcon
            label="Excluir"
            title="Excluir usuário"
            onClick={() => handleExcluirAcao(row)}
            svg={DeleteIcon}
            variant="danger"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {erroBusca && <Alert variant="danger">{erroBusca}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}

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
          />
          {!usuarioBuscado && (
            <Pagination
              pageNumber={pageNumber}
              totalPages={totalPages}
              totalElements={totalElements}
              onPageChange={goToPage}
              loading={loading}
              pageSize={10}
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
