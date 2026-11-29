import { useState } from 'react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { useToast } from '../../../contexts/ToastContext';
import { saveEmpenho } from '../../../services/api';
import type { EmpenhoDto } from '../../../types';

// PORTE 1:1 de src/pages/CadastroTabs/QuickFormEmpenho.tsx (validação, payload
// mínimo e chamada à API inalterados; somente JSX/classes trocadas).

export interface QuickFormEmpenhoV2Props {
  isOpen: boolean;
  onClose: () => void;
  /** Chamado com o empenho recém-cadastrado para preencher o vínculo. */
  onCreated: (numero: number, ano: number) => void;
}

export default function QuickFormEmpenhoV2({ isOpen, onClose, onCreated }: QuickFormEmpenhoV2Props) {
  const [numero, setNumero] = useState('');
  const [ano, setAno] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<EmpenhoDto | null>(null);
  const { success: toastSuccess } = useToast();

  async function handleSave() {
    setError(null);
    setSuccess(null);

    if (!numero || !ano) {
      setError('Informe o Nº do Empenho e o Ano.');
      return;
    }

    const dto = {
      numero: parseInt(numero, 10),
      ano: parseInt(ano, 10),
    } as EmpenhoDto;

    setLoading(true);
    const result = await saveEmpenho(dto);
    setLoading(false);

    if (result.data) {
      setSuccess(result.data);
      toastSuccess('Empenho cadastrado com sucesso!');
      setNumero('');
      setAno('');
      onCreated(dto.numero, dto.ano);
    } else {
      setError(result.errorMessage ?? 'Erro ao salvar empenho.');
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cadastrar empenho rápido">
      <p className="text-xs text-ui-muted mb-4">
        O empenho é criado com número e ano. Complete os demais dados na tela de Empenhos.
      </p>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && (
        <Alert variant="success">
          ✔ Empenho cadastrado: Nº {success.numero} / {success.ano}
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Input
          id="quick-empenho-numero"
          label="Nº Empenho"
          type="number"
          value={numero}
          onChange={e => { setNumero(e.target.value); setSuccess(null); }}
          required
        />
        <Input
          id="quick-empenho-ano"
          label="Ano"
          type="number"
          value={ano}
          onChange={e => { setAno(e.target.value); setSuccess(null); }}
          required
        />
      </div>

      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button variant="primary" onClick={handleSave} loading={loading}>
          Cadastrar empenho
        </Button>
      </div>
    </Modal>
  );
}
