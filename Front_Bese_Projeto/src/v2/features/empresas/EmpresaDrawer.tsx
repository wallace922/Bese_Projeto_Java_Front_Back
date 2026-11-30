import { useState, useCallback } from 'react';
import { Drawer } from '../../components/Drawer';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { MaskedInput } from '../../components/MaskedInput';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import type { EmpresaDto } from '../../../types';
import { updateEmpresa, saveEmpresa, findEmpresaByCnpj } from '../../../services/api';
import { formatCNPJ } from '../../../lib/utils';

export interface EmpresaDrawerProps {
  isOpen: boolean;
  mode: 'novo' | 'editar' | 'ver';
  record: EmpresaDto | null;
  onClose: () => void;
  onSuccess: () => void;
  /** No modo "ver", mostra botão que abre o modo edição (como NotaViewDrawer). */
  onEditar?: () => void;
}

/** Drawer de Empresa — novo/editar/ver (§8.5). */
export function EmpresaDrawer({
  isOpen,
  mode,
  record,
  onClose,
  onSuccess,
  onEditar,
}: EmpresaDrawerProps) {
  const [cnpj, setCnpj] = useState(record?.cnpj ?? '');
  const [nome, setNome] = useState(record?.nome ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [empresaEncontrada, setEmpresaEncontrada] = useState<EmpresaDto | null>(null);

  const modoEdicao = mode === 'editar';
  const modoVisualizacao = mode === 'ver';

  const handleSalvar = useCallback(async () => {
    const cnpjDigitos = cnpj.replace(/\D/g, '');
    if (cnpjDigitos.length !== 14) {
      setError('CNPJ deve ter 14 dígitos.');
      return;
    }
    if (!nome.trim()) {
      setError('Nome é obrigatório.');
      return;
    }

    setLoading(true);
    setError(null);

    // D-09: aviso sobre alterar CNPJ (o backend resolve pela chave natural)
    const result = modoEdicao && record
      ? await updateEmpresa({ ...record, nome: nome.trim(), cnpj: cnpjDigitos })
      : await saveEmpresa({ cnpj: cnpjDigitos, nome: nome.trim() });

    setLoading(false);

    if (result.data) {
      onSuccess();
      onClose();
    } else {
      setError(result.errorMessage ?? 'Erro ao salvar empresa.');
    }
  }, [cnpj, nome, modoEdicao, record, onSuccess, onClose]);

  const handleBuscarCnpj = useCallback(async () => {
    const digitos = cnpj.replace(/\D/g, '');
    if (digitos.length !== 14) return;
    const result = await findEmpresaByCnpj(digitos);
    if (result.data) {
      setEmpresaEncontrada(result.data);
      setNome(result.data.nome);
    } else {
      setEmpresaEncontrada(null);
    }
  }, [cnpj]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        modoEdicao ? 'Editar Empresa' : modoVisualizacao ? 'Visualizar Empresa' : 'Nova Empresa'
      }
      size="md"
    >
      {error && <Alert variant="danger">{error}</Alert>}

      {!modoVisualizacao && (
        <>
          <Field label="CNPJ" required hint="14 dígitos, será enviado sem máscara">
            <MaskedInput
              mask="cnpj"
              value={cnpj}
              onValueChange={setCnpj}
              disabled={modoEdicao && !!record}
              onBlur={modoEdicao ? handleBuscarCnpj : undefined}
            />
          </Field>
          {modoEdicao && !!record && empresaEncontrada && (
            <Alert variant="warning">
              D-09: alterar o CNPJ de uma empresa existente é apenas informativo — o backend
              resolve o registro pela chave natural e não renomeia efetivamente.
            </Alert>
          )}
          <Field label="Nome Razão Social" required>
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              disabled={modoVisualizacao}
            />
          </Field>
        </>
      )}

      {modoVisualizacao && !!record && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">CNPJ</span>
            <span className="font-mono text-ui-text">{formatCNPJ(record.cnpj)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">Nome</span>
            <span className="text-ui-text">{record.nome}</span>
          </div>
        </div>
      )}

      {modoVisualizacao && onEditar && (
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="ghost" onClick={onClose}>
            Fechar
          </Button>
          <Button variant="primary" onClick={onEditar}>
            Editar
          </Button>
        </div>
      )}

      {!modoVisualizacao && (
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={handleSalvar}
            loading={loading}
            disabled={loading || (modoEdicao && !nome.trim())}
          >
            {modoEdicao ? 'Salvar alterações' : 'Criar empresa'}
          </Button>
        </div>
      )}
    </Drawer>
  );
}

export default EmpresaDrawer;
