import { useState, useCallback } from 'react';
import { Drawer } from '../../components/Drawer';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import { useToast } from '../../../contexts/ToastContext';
import {
  createTaxRuleVersion,
  updateTaxRule,
  getOpcoesReceitaPorEfd,
} from '../../../services/api';
import type { TaxRuleDto } from '../../../types';

export interface RegraImpostoDrawerProps {
  isOpen: boolean;
  mode: 'novo' | 'editar';
  record: TaxRuleDto | null;
  onClose: () => void;
  onSuccess: () => void;
}

/** Drawer de Regras de Imposto — novo/editar (§8.8). */
export default function RegraImpostoDrawer({
  isOpen,
  mode,
  record,
  onClose,
  onSuccess,
}: RegraImpostoDrawerProps) {
  const { success } = useToast();
  const [codEfd, setCodEfd] = useState(record?.codEfd?.toString() ?? '');
  const [codigoReceita, setCodigoReceita] = useState(record?.codigoReceita?.toString() ?? '');
  const [descricao, setDescricao] = useState(record?.description ?? '');
  const [dataInicioVigencia, setDataInicioVigencia] = useState(record?.dataInicioVigencia ?? '');
  const [dataFimVigencia, setDataFimVigencia] = useState(record?.dataFimVigencia ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opcoes, setOpcoes] = useState<Array<{ codigoReceita: number; description: string }>>([]);

  const modoEdicao = mode === 'editar';

  const handleSalvar = useCallback(async () => {
    const codEfdNum = parseInt(codEfd, 10);
    const codigoReceitaNum = parseInt(codigoReceita, 10);

    if (!codEfdNum || codEfdNum <= 0) {
      setError('Código EFD é obrigatório.');
      return;
    }
    if (!descricao.trim()) {
      setError('Descrição é obrigatória.');
      return;
    }
    if (!dataInicioVigencia) {
      setError('Início de vigência é obrigatório.');
      return;
    }
    if (!codigoReceitaNum) {
      setError('Código de Receita é obrigatório.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const dto = {
        codEfd: codEfdNum,
        codigoReceita: codigoReceitaNum,
        description: descricao.trim(),
        dataInicioVigencia,
        dataFimVigencia: dataFimVigencia || null,
        items: [],
      };

      if (modoEdicao && record && record.id) {
        await updateTaxRule(record.id, dto);
      } else {
        await createTaxRuleVersion(dto);
      }

      success('Regra de Imposto salva com sucesso!');
      onSuccess();
      onClose();
    } catch (e: any) {
      setError(e?.response?.status === 429
        ? 'Muitas tentativas. Aguarde um minuto.'
        : 'Erro ao salvar regra de imposto.');
    } finally {
      setLoading(false);
    }
  }, [codEfd, codigoReceita, descricao, dataInicioVigencia, dataFimVigencia, modoEdicao, record, onSuccess, onClose, success]);

  const handleCodEfdChange = useCallback(async (value: string) => {
    setCodEfd(value);
    if (!value) {
      setOpcoes([]);
      setCodigoReceita('');
      return;
    }
    const codEfdNum = parseInt(value, 10);
    if (!codEfdNum || !dataInicioVigencia) return;
    const res = await getOpcoesReceitaPorEfd(codEfdNum, dataInicioVigencia);
    if (res.data) {
      setOpcoes(res.data.map((o: any) => ({ codigoReceita: o.codigoReceita, description: o.description })));
    }
  }, [dataInicioVigencia]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={modoEdicao ? 'Editar Regra de Imposto' : 'Nova Regra de Imposto'}
      size="md"
    >
      {error && <Alert variant="danger">{error}</Alert>}

      {!modoEdicao && (
        <>
          <Field label="Código EFD" required hint="Código EFD da regra de imposto">
            <Input
              type="number"
              value={codEfd}
              onChange={(e) => void handleCodEfdChange(e.target.value)}
              disabled={modoEdicao && !!record}
            />
          </Field>
          <Field label="Data Início Vigência" required hint="yyyy-MM-dd">
            <Input
              type="date"
              value={dataInicioVigencia}
              onChange={(e) => setDataInicioVigencia(e.target.value)}
              disabled={modoEdicao && !!record}
            />
          </Field>
          <Field label="Código de Receita" required hint="Selecione o código de receita vigente">
            <select
              value={codigoReceita}
              onChange={(e) => setCodigoReceita(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-ui-border bg-ui-surface text-ui-text focus-visible:ring-2 focus-visible:ring-ui-ring"
            >
              <option value="">Selecione o código de receita</option>
              {opcoes.map((o) => (
                <option key={o.codigoReceita} value={o.codigoReceita.toString()}>
                  {o.codigoReceita} — {o.description}
                </option>
              ))}
            </select>
          </Field>
        </>
      )}

      {!modoEdicao && (
        <>
          <Field label="Código de Receita" required hint="Selecione o código de receita vigente">
            <select
              value={codigoReceita}
              onChange={(e) => setCodigoReceita(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-ui-border bg-ui-surface text-ui-text focus-visible:ring-2 focus-visible:ring-ui-ring"
            >
              <option value="">Selecione o código de receita</option>
              {opcoes.map((o) => (
                <option key={o.codigoReceita} value={o.codigoReceita.toString()}>
                  {o.codigoReceita} — {o.description}
                </option>
              ))}
            </select>
          </Field>
        </>
      )}

      <Field label="Descrição" required hint="Descrição da regra (máx. 300 caracteres)">
        <Input
          type="text"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          maxLength={300}
        />
      </Field>

      <Field label="Data Fim Vigência" hint="Opcional: data de fim de vigência">
        <Input
          type="date"
          value={dataFimVigencia}
          onChange={(e) => setDataFimVigencia(e.target.value)}
          disabled={modoEdicao && !!record}
        />
      </Field>

      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          variant="primary"
          onClick={handleSalvar}
          loading={loading}
          disabled={loading || !descricao.trim() || !codEfd || !codigoReceita || !dataInicioVigencia}
        >
          {modoEdicao ? 'Salvar alterações' : 'Criar regra'}
        </Button>
      </div>
    </Drawer>
  );
}
