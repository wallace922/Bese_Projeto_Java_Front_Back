import { useState, useCallback, useEffect } from 'react';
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
import { toInputDate } from '../../../lib/utils';
import type { TaxRuleDto, TaxRuleItemDto } from '../../../types';
import TaxRuleItemEditorV2 from './TaxRuleItemEditorV2';

export interface RegraImpostoDrawerProps {
  isOpen: boolean;
  mode: 'novo' | 'editar';
  record: TaxRuleDto | null;
  onClose: () => void;
  onSuccess: () => void;
}

/** Drawer de Regras de Imposto — novo/editar completo (§8.8).
 * No modo editar permite alterar código de receita, descrição, fim de
 * vigência e os IMPOSTOS (items: tipo + alíquota) — PUT /API/TaxRule/{id}.
 * codEfd não é editável (o backend ignora o campo no PUT). */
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
  // A API devolve dd/MM/yyyy; o input date precisa de yyyy-MM-dd
  const [dataInicioVigencia, setDataInicioVigencia] = useState(
    record?.dataInicioVigencia ? toInputDate(record.dataInicioVigencia) : ''
  );
  const [dataFimVigencia, setDataFimVigencia] = useState(
    record?.dataFimVigencia ? toInputDate(record.dataFimVigencia) : ''
  );
  const [items, setItems] = useState<TaxRuleItemDto[]>(
    record?.items?.map((it) => ({ ...it })) ?? []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opcoes, setOpcoes] = useState<Array<{ codigoReceita: number; description: string }>>([]);

  const modoEdicao = mode === 'editar';

  // No modo editar, carrega as opções de código de receita para o codEfd/data
  // do registro, para o select vir preenchido e editável.
  useEffect(() => {
    if (!modoEdicao || !record?.codEfd || !dataInicioVigencia) return;
    void (async () => {
      const res = await getOpcoesReceitaPorEfd(record.codEfd, dataInicioVigencia);
      if (res.data) {
        setOpcoes(res.data.map((o: any) => ({ codigoReceita: o.codigoReceita, description: o.description })));
      }
    })();
  }, [modoEdicao, record?.codEfd, dataInicioVigencia]);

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
    if (descricao.trim().length > 300) {
      setError('A descrição deve ter no máximo 300 caracteres.');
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
    if (items.some((it) => !it.taxType.trim())) {
      setError('Todos os tipos de imposto devem ser preenchidos.');
      return;
    }
    if (items.some((it) => isNaN(it.rate) || it.rate < 0)) {
      setError('As alíquotas não podem ser valores negativos ou inválidos.');
      return;
    }

    setLoading(true);
    setError(null);

    // Itens vão no payload nos dois modos (POST exige; PUT é onde os
    // impostos são alterados de fato — antes enviava items: [] e apagava).
    const base = {
      codigoReceita: codigoReceitaNum,
      description: descricao.trim(),
      dataInicioVigencia,
      dataFimVigencia: dataFimVigencia || null,
      items,
    };

    const result = modoEdicao && record?.id
      ? await updateTaxRule(record.id, base)
      : await createTaxRuleVersion({ ...base, codEfd: codEfdNum });

    setLoading(false);

    if (result.data) {
      success('Regra de Imposto salva com sucesso!');
      onSuccess();
      onClose();
    } else {
      setError(result.errorMessage ?? 'Erro ao salvar regra de imposto.');
    }
  }, [codEfd, codigoReceita, descricao, dataInicioVigencia, dataFimVigencia, items, modoEdicao, record, onSuccess, onClose, success]);

  // Carrega as opções de código de receita quando codEfd + data estão presentes
  const carregarOpcoes = useCallback(async (codEfdValue: string, dataValue: string) => {
    const codEfdNum = parseInt(codEfdValue, 10);
    if (!codEfdNum || !dataValue) return;
    const res = await getOpcoesReceitaPorEfd(codEfdNum, dataValue);
    if (res.data) {
      setOpcoes(res.data.map((o: any) => ({ codigoReceita: o.codigoReceita, description: o.description })));
    }
  }, []);

  const handleCodEfdChange = useCallback((value: string) => {
    setCodEfd(value);
    if (!value) {
      setOpcoes([]);
      setCodigoReceita('');
      return;
    }
    void carregarOpcoes(value, dataInicioVigencia);
  }, [carregarOpcoes, dataInicioVigencia]);

  const handleDataInicioChange = useCallback((value: string) => {
    setDataInicioVigencia(value);
    void carregarOpcoes(codEfd, value);
  }, [carregarOpcoes, codEfd]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={modoEdicao ? 'Editar Regra de Imposto' : 'Nova Regra de Imposto'}
      size="md"
    >
      {error && <Alert variant="danger">{error}</Alert>}

      <Field label="Código EFD" required hint={modoEdicao ? 'Não editável (o backend ignora no PUT)' : 'Código EFD da regra de imposto'}>
        <Input
          type="number"
          value={codEfd}
          onChange={(e) => void handleCodEfdChange(e.target.value)}
          disabled={modoEdicao}
        />
      </Field>

      <Field label="Data Início Vigência" required hint="yyyy-MM-dd">
        <Input
          type="date"
          value={dataInicioVigencia}
          onChange={(e) => handleDataInicioChange(e.target.value)}
        />
      </Field>

      <Field label="Código de Receita" required hint="Selecione o código de receita vigente">
        <select
          aria-label="Código de Receita"
          value={codigoReceita}
          onChange={(e) => setCodigoReceita(e.target.value)}
          className="w-full rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
        >
          <option value="">Selecione o código de receita</option>
          {opcoes.map((o) => (
            <option key={o.codigoReceita} value={o.codigoReceita.toString()}>
              {o.codigoReceita} — {o.description}
            </option>
          ))}
          {/* Garante que o valor atual do registro apareça mesmo se não vier nas opções */}
          {codigoReceita && !opcoes.some((o) => o.codigoReceita.toString() === codigoReceita) && (
            <option value={codigoReceita}>{codigoReceita}</option>
          )}
        </select>
      </Field>

      <Field label="Descrição" required hint="Descrição da regra (máx. 300 caracteres)">
        <Input
          type="text"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          maxLength={300}
        />
      </Field>

      <Field label="Data Fim Vigência" hint="Opcional: data de fim de vigência (encerra a regra)">
        <Input
          type="date"
          value={dataFimVigencia}
          onChange={(e) => setDataFimVigencia(e.target.value)}
        />
      </Field>

      <Field label="Impostos (itens da regra)" hint="Tipo (IR, CSLL, COFINS, PIS_PASEP...) e alíquota em %">
        <TaxRuleItemEditorV2 items={items} onChange={setItems} />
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
