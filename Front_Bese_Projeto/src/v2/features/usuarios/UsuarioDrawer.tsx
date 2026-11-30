import { useCallback, useState } from 'react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Drawer } from '../../components/Drawer';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { useToast } from '../../../contexts/ToastContext';
import { createUser, updateUser } from '../../../services/api';
import type { Role, UserDto } from '../../../types';
import { maskCpf } from '../../../lib/utils';

export interface UsuarioDrawerProps {
  isOpen: boolean;
  mode: 'novo' | 'editar';
  record: UserDto | null;
  onClose: () => void;
  onSuccess: () => void;
}

/** Drawer de Usuário — novo/editar (§8.10). */
export function UsuarioDrawer({
  isOpen,
  mode,
  record,
  onClose,
  onSuccess,
}: UsuarioDrawerProps) {
  const { success, error: toastError } = useToast();
  const [nome, setNome] = useState(record?.name ?? '');
  const [cpf, setCpf] = useState(record?.cpf ?? '');
  const [senha, setSenha] = useState('');
  const [role, setRole] = useState<Role>(record?.role ?? 'USER');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const modoEdicao = mode === 'editar';

  const handleSalvar = useCallback(async () => {
    if (!nome.trim()) {
      setError('Nome é obrigatório.');
      return;
    }

    const cpfDigitos = cpf.replace(/\D/g, '');
    if (!modoEdicao && cpfDigitos.length !== 11) {
      setError('CPF deve ter 11 dígitos.');
      return;
    }

    if (senha && senha.length < 6) {
      setError('Senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (!modoEdicao && !senha) {
      setError('Senha é obrigatória.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = modoEdicao && record
        ? await updateUser(record.id, {
            name: nome.trim(),
            role,
            ...(senha ? { password: senha } : {}),
          })
        : await createUser({ name: nome.trim(), cpf: cpfDigitos, password: senha, role });

      if (!result.data) {
        const mensagem = result.errorMessage ?? 'Erro ao salvar usuário.';
        setError(mensagem);
        toastError(mensagem);
        return;
      }

      success(`Usuário "${result.data.name}" salvo com sucesso!`);
      onSuccess();
      onClose();
    } catch {
      setError('Erro ao salvar usuário.');
      toastError('Erro ao salvar usuário.');
    } finally {
      setLoading(false);
    }
  }, [cpf, modoEdicao, nome, onClose, onSuccess, record, role, senha, success, toastError]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={modoEdicao ? 'Editar Usuário' : 'Novo Usuário'}
      size="md"
    >
      {error && <Alert variant="danger">{error}</Alert>}

      {modoEdicao && record && (
        <Alert variant="info">
          ID {record.id} · CPF {maskCpf(record.cpf)} — o CPF não pode ser alterado.
        </Alert>
      )}

      <Field label="Nome" required>
        <Input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={200}
          disabled={loading}
        />
      </Field>

      {!modoEdicao && (
        <Field label="CPF" required hint="Apenas números (11 dígitos)">
          <Input
            inputMode="numeric"
            value={cpf}
            onChange={(e) => setCpf(e.target.value.replace(/\D/g, '').slice(0, 11))}
            placeholder="00000000000"
            disabled={loading}
          />
        </Field>
      )}

      <Field
        label={modoEdicao ? 'Nova Senha' : 'Senha'}
        required={!modoEdicao}
        hint={modoEdicao ? 'Deixe em branco para não alterar' : 'Mínimo de 6 caracteres'}
      >
        <Input
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="new-password"
          disabled={loading}
        />
      </Field>

      <Field label="Perfil" required hint="Administradores podem gerenciar usuários e regras">
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          disabled={loading}
          className="w-full rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
        >
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
        </select>
      </Field>

      <Alert variant="warning">
        O sistema impede excluir a si mesmo e o último administrador.
      </Alert>

      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          variant="primary"
          onClick={() => void handleSalvar()}
          loading={loading}
          disabled={loading || !nome.trim() || (!modoEdicao && cpf.replace(/\D/g, '').length !== 11)}
        >
          {modoEdicao ? 'Salvar alterações' : 'Criar usuário'}
        </Button>
      </div>
    </Drawer>
  );
}

export default UsuarioDrawer;
