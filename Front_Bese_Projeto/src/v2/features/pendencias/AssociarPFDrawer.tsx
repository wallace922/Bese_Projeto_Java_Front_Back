import { useState, useCallback } from 'react';
import { Drawer } from '../../components/Drawer';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import { useToast } from '../../../contexts/ToastContext';
import { updatePaymentEmpenho, findEmpenhoByNumeroEAno, findFinancialPlanningByNumber } from '../../../services/api';
import type { PaymentNoteEmpenhoBasicDto } from '../../../types';

export interface AssociarPFDrawerProps {
  isOpen: boolean;
  record: PaymentNoteEmpenhoBasicDto;
  onClose: () => void;
  onSuccess: () => void;
}

/** Drawer para associar um Planejamento Financeiro (PF) a um vínculo sem planejamento (§8.3). */
export function AssociarPFDrawer({
  isOpen,
  record,
  onClose,
  onSuccess,
}: AssociarPFDrawerProps) {
  const { success, error: toastError } = useToast();
  const [numeroPF, setNumeroPF] = useState('');
  const [anoPF, setAnoPF] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [encontrados, setEncontrados] = useState<{ np?: string; empenho?: string; pf?: string }>({});

  const handleAssociar = useCallback(async () => {
    const numeroPFNum = parseInt(numeroPF, 10);
    const anoPFNum = parseInt(anoPF, 10);

    if (!numeroPFNum || numeroPFNum <= 0) {
      setError('Número do PF é obrigatório.');
      return;
    }
    if (!anoPFNum || anoPFNum < 1900 || anoPFNum > 2100) {
      setError('Ano do PF deve estar entre 1900 e 2100.');
      return;
    }

    setLoading(true);
    setError(null);
    setEncontrados({});

    try {
      // Extrai o ano da data de liquidação da NP (formato dd/MM/yyyy)
      const nota = record.paymentNoteBasicDto;
      const anoNP = nota?.dataLiquidacao ? parseInt(nota.dataLiquidacao.split('/')[2] ?? '0', 10) : undefined;

      // Busca Empenho e PF em paralelo (NP já é o próprio vínculo)
      // (campos de Empenho podem ser nulos em registros antigos — usa ?? 0)
      const [empenhoRes, pfRes] = await Promise.all([
        findEmpenhoByNumeroEAno(record.empenhoDto?.numero ?? 0, record.empenhoDto?.ano ?? 0),
        findFinancialPlanningByNumber(numeroPFNum, anoPFNum),
      ]);

      const naoEncontrados: string[] = [];
      if (!nota) naoEncontrados.push(`NP ${record.paymentNoteBasicDto?.numeroNp ?? '?'}/${anoNP ?? '?'}`);
      if (!empenhoRes.data) naoEncontrados.push(`Empenho ${record.empenhoDto?.numero ?? '?'}/${record.empenhoDto?.ano ?? '?'}`);
      if (!pfRes.data) naoEncontrados.push(`PF ${numeroPF}/${anoPF}`);

      if (naoEncontrados.length > 0) {
        setEncontrados({
          np: nota ? '✓' : '✗',
          empenho: empenhoRes.data ? '✓' : '✗',
          pf: pfRes.data ? '✓' : '✗',
        });
        setError(`Não foram encontrados: ${naoEncontrados.join(', ')}`);
        setLoading(false);
        return;
      }

      setEncontrados({ np: '✓', empenho: '✓', pf: '✓' });

      // Chama updatePaymentEmpenho para associar o PF
      await updatePaymentEmpenho(record.id, {
        paymentNote: {
          numeroNp: record.paymentNoteBasicDto?.numeroNp ?? 0,
          dataLiquidacao: nota?.dataLiquidacao ?? '',
        },
        empenho: {
          numero: record.empenhoDto?.numero ?? 0,
          ano: record.empenhoDto?.ano ?? 0,
        },
        financialPlanning: {
          numero: numeroPFNum,
          data: pfRes.data?.data ?? '',
        },
        value: record.value,
      });

      success('PF associado com sucesso!');
      onSuccess();
      onClose();
    } catch (e: any) {
      setError(e?.response?.status === 429
        ? 'Muitas tentativas. Aguarde um minuto.'
        : 'Erro ao associar PF.');
    } finally {
      setLoading(false);
    }
  }, [numeroPF, anoPF, record, onSuccess, onClose, success, toastError]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Associar Planejamento Financeiro (PF)"
      size="md"
    >
      {error && <Alert variant="danger">{error}</Alert>}

      <Field label="Número do PF" required hint="Número do planejamento financeiro">
        <Input
          type="number"
          value={numeroPF}
          onChange={(e) => setNumeroPF(e.target.value)}
        />
      </Field>
      <Field label="Ano do PF" required hint="1900 a 2100">
        <Input
          type="number"
          value={anoPF}
          onChange={(e) => setAnoPF(e.target.value)}
        />
      </Field>

      {Object.keys(encontrados).length > 0 && (
        <div className="mt-4 p-3 rounded-ui-lg border border-ui-border bg-ui-surface-2">
          <p className="text-[11px] uppercase tracking-wider font-bold text-ui-muted mb-2">Validação:</p>
          <div className="flex items-center gap-2 text-xs">
            <span>NP:</span>
            <span className={`font-mono ${encontrados.np === '✓' ? 'text-ui-success' : 'text-ui-danger'}`}>{encontrados.np}</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span>Empenho:</span>
            <span className={`font-mono ${encontrados.empenho === '✓' ? 'text-ui-success' : 'text-ui-danger'}`}>{encontrados.empenho}</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span>PF:</span>
            <span className={`font-mono ${encontrados.pf === '✓' ? 'text-ui-success' : 'text-ui-danger'}`}>{encontrados.pf}</span>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          variant="primary"
          onClick={handleAssociar}
          loading={loading}
          disabled={loading}
        >
          Associar PF
        </Button>
      </div>
    </Drawer>
  );
}

export default AssociarPFDrawer;
