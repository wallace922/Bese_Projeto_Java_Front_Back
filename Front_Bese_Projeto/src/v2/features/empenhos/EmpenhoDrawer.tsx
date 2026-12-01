import { useState, useCallback } from 'react';
import { Drawer } from '../../components/Drawer';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import type { EmpenhoDto } from '../../../types';
import { saveEmpenho, updateEmpenho } from '../../../services/api';

export interface EmpenhoDrawerProps {
  isOpen: boolean;
  mode: 'novo' | 'editar' | 'ver';
  record: EmpenhoDto | null;
  onClose: () => void;
  onSuccess: () => void;
  /** No modo "ver", mostra botão que abre o modo edição. */
  onEditar?: () => void;
}

/** Drawer de Empenho — novo/editar/ver (§8.6). */
export function EmpenhoDrawer({
  isOpen,
  mode,
  record,
  onClose,
  onSuccess,
  onEditar,
}: EmpenhoDrawerProps) {
  const [numero, setNumero] = useState(record?.numero?.toString() ?? '');
  const [ano, setAno] = useState(record?.ano?.toString() ?? '');
  const [planoInterno, setPlanoInterno] = useState(record?.internalPlan ?? '');
  const [natureza, setNatureza] = useState(record?.nature?.toString() ?? '');
  const [fonteOrigem, setFonteOrigem] = useState(
    record?.fontDeOrigin != null ? String(record.fontDeOrigin) : ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const modoEdicao = mode === 'editar';
  const modoVisualizacao = mode === 'ver';

  const handleSalvar = useCallback(async () => {
    const numeroNum = parseInt(numero, 10);
    const anoNum = parseInt(ano, 10);
    // Só Número e Ano são obrigatórios — Plano Interno, Natureza e Fonte de Origem são opcionais
    const naturezaNum = natureza.trim() !== '' ? parseInt(natureza, 10) : undefined;

    if (!numeroNum || numeroNum <= 0) {
      setError('Número do empenho deve ser maior que zero.');
      return;
    }
    if (!anoNum || anoNum < 1900 || anoNum > 2050) {
      setError('Ano deve estar entre 1900 e 2050.');
      return;
    }
    if (natureza.trim() !== '' && (naturezaNum == null || isNaN(naturezaNum))) {
      setError('Natureza deve ser um número válido.');
      return;
    }
    if (planoInterno.trim().length > 11) {
      setError('Plano interno deve ter no máximo 11 caracteres.');
      return;
    }
    if (fonteOrigem.trim().length > 11) {
      setError('Fonte de origem deve ter no máximo 11 caracteres.');
      return;
    }

    setLoading(true);
    setError(null);

    const dto: EmpenhoDto = {
      numero: numeroNum,
      ano: anoNum,
      internalPlan: planoInterno.trim() !== '' ? planoInterno.trim().toUpperCase() : undefined,
      nature: naturezaNum,
      fontDeOrigin: fonteOrigem.trim() !== '' ? fonteOrigem.trim() : undefined,
    };

    const result = modoEdicao && record
      ? await updateEmpenho({ ...dto, id: record.id })
      : await saveEmpenho(dto);

    setLoading(false);

    if (result.data) {
      onSuccess();
      onClose();
    } else {
      setError(result.errorMessage ?? 'Erro ao salvar empenho.');
    }
  }, [numero, ano, planoInterno, natureza, fonteOrigem, modoEdicao, record, onSuccess, onClose]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        modoEdicao ? 'Editar Empenho' : modoVisualizacao ? 'Visualizar Empenho' : 'Novo Empenho'
      }
      size="md"
    >
      {error && <Alert variant="danger">{error}</Alert>}

      {!modoVisualizacao && (
        <>
          <Field label="Número" required hint="Deve ser maior que zero">
            <Input
              type="number"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              disabled={modoEdicao && !!record}
            />
          </Field>
          <Field label="Ano" required hint="1900 a 2050">
            <Input
              type="number"
              value={ano}
              onChange={(e) => setAno(e.target.value)}
              disabled={modoEdicao && !!record}
            />
          </Field>
          <Field label="Plano Interno" hint="Opcional — ≤ 11 caracteres, convertido para maiúsculas">
            <Input
              value={planoInterno}
              onChange={(e) => setPlanoInterno(e.target.value)}
              maxLength={11}
              disabled={modoVisualizacao}
            />
          </Field>
          <Field label="Natureza" hint="Opcional — código numérico da natureza">
            <Input
              type="number"
              value={natureza}
              onChange={(e) => setNatureza(e.target.value)}
              disabled={modoVisualizacao}
            />
          </Field>
          <Field label="Fonte de Origem" hint="Opcional — texto livre, máx. 11 caracteres">
            <Input
              type="text"
              maxLength={11}
              value={fonteOrigem}
              onChange={(e) => setFonteOrigem(e.target.value)}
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
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">Ano</span>
            <span className="font-mono text-ui-text">{record.ano}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">Plano Interno</span>
            <span className="text-ui-text">{record.internalPlan}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">Natureza</span>
            <span className="font-mono text-ui-text">{record.nature}</span>
          </div>
          {record.fontDeOrigin != null && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-wider text-ui-muted">Fonte Origem</span>
              <span className="font-mono text-ui-text">{record.fontDeOrigin}</span>
            </div>
          )}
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
            {modoEdicao ? 'Salvar alterações' : 'Criar empenho'}
          </Button>
        </div>
      )}
    </Drawer>
  );
}

export default EmpenhoDrawer;
