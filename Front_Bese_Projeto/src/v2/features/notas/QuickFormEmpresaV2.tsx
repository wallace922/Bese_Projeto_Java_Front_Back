import { useState } from 'react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { useToast } from '../../../contexts/ToastContext';
import { saveEmpresa } from '../../../services/api';
import { formatCNPJ } from '../../../lib/utils';
import type { EmpresaDto } from '../../../types';

// PORTE 1:1 de src/pages/CadastroTabs/QuickFormEmpresa.tsx (máscara, validação
// e chamada à API inalteradas; somente JSX/classes trocadas e onCreated adicionado).

export interface QuickFormEmpresaV2Props {
  isOpen: boolean;
  onClose: () => void;
  /** Chamado com a empresa recém-cadastrada para preencher o formulário de NP. */
  onCreated: (empresa: EmpresaDto) => void;
}

/** Cópia da máscara da v1: formata progressivamente enquanto o usuário digita. */
function applyCnpjMask(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export default function QuickFormEmpresaV2({ isOpen, onClose, onCreated }: QuickFormEmpresaV2Props) {
  const [cnpj, setCnpj] = useState('');
  const [nome, setNome] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<EmpresaDto | null>(null);
  const { success: toastSuccess } = useToast();

  function handleCnpj(v: string) {
    setCnpj(applyCnpjMask(v));
    setError(null);
    setSuccess(null);
  }

  async function handleSave() {
    setError(null);
    setSuccess(null);

    const rawCnpj = cnpj.replace(/\D/g, '');
    if (rawCnpj.length !== 14) {
      setError('CNPJ inválido. Deve conter 14 dígitos.');
      return;
    }
    if (!nome.trim()) {
      setError('Informe o nome da empresa.');
      return;
    }

    setLoading(true);
    const dto: EmpresaDto = { nome: nome.trim(), cnpj: rawCnpj };
    const result = await saveEmpresa(dto);
    if (result.data) {
      setSuccess(result.data);
      toastSuccess('Empresa cadastrada com sucesso!');
      setCnpj('');
      setNome('');
      onCreated(result.data);
    } else {
      setError(result.errorMessage ?? 'Erro ao salvar empresa.');
    }
    setLoading(false);
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cadastrar empresa">
      <p className="text-xs text-ui-muted mb-4">
        Cadastre a empresa sem sair da nota e preencha o CNPJ automaticamente.
      </p>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && (
        <Alert variant="success">
          ✔ Empresa cadastrada: {formatCNPJ(success.cnpj)} — {success.nome}
        </Alert>
      )}

      <Input
        id="quick-empresa-cnpj"
        label="CNPJ"
        placeholder="XX.XXX.XXX/XXXX-XX"
        value={cnpj}
        onChange={e => handleCnpj(e.target.value)}
        maxLength={18}
      />
      <Input
        id="quick-empresa-nome"
        label="Nome da Empresa"
        placeholder="Razão Social"
        value={nome}
        onChange={e => { setNome(e.target.value); setSuccess(null); }}
      />

      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button variant="primary" onClick={handleSave} loading={loading}>
          Cadastrar empresa
        </Button>
      </div>
    </Modal>
  );
}
