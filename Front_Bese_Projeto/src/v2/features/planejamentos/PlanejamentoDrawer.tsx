import { useState, useCallback } from 'react';
import { Drawer } from '../../components/Drawer';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import type { FinancialPlanningDto } from '../../../types';
import { saveFinancialPlanning, updateFinancialPlanning } from '../../../services/api';

export interface PlanejamentoDrawerProps {
  isOpen: boolean;
  mode: 'novo' | 'editar' | 'ver';
  record: FinancialPlanningDto | null;
  onClose: () => void;
  onSuccess: () => void;
  /** No modo "ver", mostra botão que abre o modo edição. */
  onEditar?: () => void;
}

/** Drawer de Planejamento Financeiro — novo/editar/ver (§8.7). */
export function PlanejamentoDrawer({
  isOpen,
  mode,
  record,
  onClose,
  onSuccess,
  onEditar,
}: PlanejamentoDrawerProps) {
  const [numero, setNumero] = useState(record?.numero?.toString() ?? '');
  const [data, setData] = useState(record?.data ?? '');
  const [vinculacao, setVinculacao] = useState(record?.vinculation?.toString() ?? '');
  const [origem, setOrigem] = useState(record?.origin?.toString() ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const modoEdicao = mode === 'editar';
  const modoVisualizacao = mode === 'ver';

  const handleSalvar = useCallback(async () => {
    const numeroNum = parseInt(numero, 10);
    const vincNum = parseInt(vinculacao, 10);
    const origNum = parseInt(origem, 10);

    if (!numeroNum || numeroNum <= 0) {
      setError('Número do planejamento deve ser maior que zero.');
      return;
    }
    if (numero.toString().length > 6) {
      setError('Número deve ter no máximo 6 dígitos.');
      return;
    }
    if (!data) {
      setError('Data é obrigatória.');
      return;
    }
    if (!vincNum) {
      setError('Vinculação é obrigatória.');
      return;
    }
    if (vinculacao.length > 3) {
      setError('Vinculação deve ter no máximo 3 dígitos.');
      return;
    }
    if (!origNum) {
      setError('Origem é obrigatória.');
      return;
    }
    if (origem.length > 6) {
      setError('Origem deve ter no máximo 6 dígitos.');
      return;
    }

    setLoading(true);
    setError(null);

    const dto: FinancialPlanningDto = {
      numero: numeroNum,
      data,
      vinculation: vincNum,
      origin: origNum,
    };

    const result = modoEdicao && record
      ? await updateFinancialPlanning({ ...dto, id: record.id })
      : await saveFinancialPlanning(dto);

    setLoading(false);

    if (result.data) {
      onSuccess();
      onClose();
    } else {
      setError(result.errorMessage ?? 'Erro ao salvar planejamento.');
    }
  }, [numero, data, vinculacao, origem, modoEdicao, record, onSuccess, onClose]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        modoEdicao
          ? 'Editar Planejamento'
          : modoVisualizacao
            ? 'Visualizar Planejamento'
            : 'Novo Planejamento'
      }
      size="md"
    >
      {error && <Alert variant="danger">{error}</Alert>}

      {!modoVisualizacao && (
        <>
          <Field label="Número" required hint="≤ 6 dígitos, maior que zero">
            <Input
              type="number"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              disabled={modoEdicao && !!record}
            />
          </Field>
          <Field label="Data" required hint="Formato yyyy-MM-dd">
            <Input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              disabled={modoVisualizacao}
            />
          </Field>
          <Field label="Vinculação" required hint="≤ 3 dígitos">
            <Input
              type="number"
              value={vinculacao}
              onChange={(e) => setVinculacao(e.target.value)}
              maxLength={3}
              disabled={modoVisualizacao}
            />
          </Field>
          <Field label="Origem" required hint="≤ 6 dígitos">
            <Input
              type="number"
              value={origem}
              onChange={(e) => setOrigem(e.target.value)}
              maxLength={6}
              disabled={modoVisualizacao}
            />
          </Field>
        </>
      )}

      {modoVisualizacao && !!record && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">Número</span>
            <span className="font-mono text-ui-text">{record.numero}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">Data</span>
            <span className="text-ui-text">{record.data}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">Vinculação</span>
            <span className="font-mono text-ui-text">{record.vinculation}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">Origem</span>
            <span className="font-mono text-ui-text">{record.origin}</span>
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
          >
            {modoEdicao ? 'Salvar alterações' : 'Criar planejamento'}
          </Button>
        </div>
      )}
    </Drawer>
  );
}

export default PlanejamentoDrawer;
