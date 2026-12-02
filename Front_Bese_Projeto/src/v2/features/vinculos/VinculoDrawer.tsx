import { useState, useCallback } from 'react';
import { Drawer } from '../../components/Drawer';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import { Badge } from '../../components/Badge';
import { useToast } from '../../../contexts/ToastContext';
import {
  updatePaymentEmpenho,
  savePaymentEmpenho,
  findNpByNumeroEAno,
  findEmpenhoByNumeroEAno,
  findFinancialPlanningByNumber,
} from '../../../services/api';
import type { PaymentNoteEmpenhoBasicDto, PaymentNoteEmpenhoDto } from '../../../types';
import { formatCurrency, extractAno } from '../../../lib/utils';

export interface VinculoDrawerProps {
  isOpen: boolean;
  mode: 'novo' | 'editar' | 'ver';
  record: PaymentNoteEmpenhoBasicDto | null;
  onClose: () => void;
  onSuccess: () => void;
  /** Modo 'ver': botão "Editar" no rodapé (troca para edição). */
  onEditar?: () => void;
  /** Pós-criação de NP (§8.4): pré-preenche o vínculo (NP, Empenho, PF e valor). */
  prefill?: {
    numeroNp: number;
    anoNp: number;
    numeroEmpenho?: number;
    anoEmpenho?: number;
    numeroPF?: number;
    anoPF?: number;
    valor?: number;
  } | null;
}

/** Drawer de Vínculo — novo/editar/ver (§8.5). */
export function VinculoDrawer({
  isOpen,
  mode,
  record,
  onClose,
  onSuccess,
  onEditar,
  prefill,
}: VinculoDrawerProps) {
  const { success, error: toastError } = useToast();
  const [numeroNp, setNumeroNp] = useState(
    record?.paymentNoteBasicDto?.numeroNp?.toString() ?? prefill?.numeroNp?.toString() ?? ''
  );
  const [anoNp, setAnoNp] = useState(prefill?.anoNp?.toString() ?? '');
  const [numeroEmpenho, setNumeroEmpenho] = useState(
    record?.empenhoDto?.numero?.toString() ?? prefill?.numeroEmpenho?.toString() ?? ''
  );
  const [anoEmpenho, setAnoEmpenho] = useState(
    record?.empenhoDto?.ano?.toString() ?? prefill?.anoEmpenho?.toString() ?? ''
  );
  const [numeroPF, setNumeroPF] = useState(prefill?.numeroPF?.toString() ?? '');
  const [anoPF, setAnoPF] = useState(prefill?.anoPF?.toString() ?? '');
  const [valor, setValor] = useState(
    record?.value?.toString() ?? (prefill?.valor != null ? prefill.valor.toString() : '')
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [encontrados, setEncontrados] = useState<{ np?: boolean; empenho?: boolean; pf?: boolean }>({});

  const modoEdicao = mode === 'editar';
  const modoVisualizacao = mode === 'ver';

  const handleSalvar = useCallback(async () => {
    const numeroNpNum = parseInt(numeroNp, 10);
    const anoNpNum = parseInt(anoNp, 10);
    const numeroEmpNum = parseInt(numeroEmpenho, 10);
    const anoEmpNum = parseInt(anoEmpenho, 10);
    const numeroPFNum = parseInt(numeroPF, 10);
    const anoPFNum = parseInt(anoPF, 10);
    const valorNum = parseFloat(valor);

    if (!numeroNpNum || numeroNpNum <= 0) {
      setError('Número da NP é obrigatório.');
      return;
    }
    if (!anoNpNum || anoNpNum < 1900 || anoNpNum > 2100) {
      setError('Ano da NP deve estar entre 1900 e 2100.');
      return;
    }
    if (!numeroEmpNum || numeroEmpNum <= 0) {
      setError('Número do Empenho é obrigatório.');
      return;
    }
    if (!anoEmpNum || anoEmpNum < 1900 || anoEmpNum > 2100) {
      setError('Ano do Empenho deve estar entre 1900 e 2100.');
      return;
    }
    if (!valorNum || valorNum <= 0) {
      setError('Valor deve ser maior que zero.');
      return;
    }

    setLoading(true);
    setError(null);
    setEncontrados({});

    try {
      // Valida NP e Empenho em paralelo
      const [npRes, empenhoRes, pfRes] = await Promise.all([
        findNpByNumeroEAno(numeroNpNum, anoNpNum),
        findEmpenhoByNumeroEAno(numeroEmpNum, anoEmpNum),
        numeroPFNum && anoPFNum
          ? findFinancialPlanningByNumber(numeroPFNum, anoPFNum)
          : Promise.resolve({ data: null, status: 200, errorMessage: null } as any),
      ]);

      const naoEncontrados: string[] = [];
      if (!npRes.data) naoEncontrados.push(`NP ${numeroNp}/${anoNp}`);
      if (!empenhoRes.data) naoEncontrados.push(`Empenho ${numeroEmpenho}/${anoEmpenho}`);
      if (numeroPFNum && anoPFNum && !pfRes.data) naoEncontrados.push(`PF ${numeroPF}/${anoPF}`);

      if (naoEncontrados.length > 0) {
        setEncontrados({
          np: !!npRes.data,
          empenho: !!empenhoRes.data,
          pf: numeroPFNum && anoPFNum ? !!pfRes.data : undefined,
        });
        setError(`Não foram encontrados: ${naoEncontrados.join(', ')}`);
        setLoading(false);
        return;
      }

      setEncontrados({ np: true, empenho: true, pf: numeroPFNum && anoPFNum ? true : undefined });

      // ATENÇÃO: os nomes dos campos DEVEM bater com o PaymentNoteEmpenhoBasicDto
      // do back-end (paymentNoteBasicDto/empenhoDto/financialPlanningBasicDto/value).
      // Enviamos os DTOs completos retornados pelos find* — o service resolve as
      // entidades persistentes a partir de numeroNp+ano e numero+ano.
      const payload: PaymentNoteEmpenhoDto = {
        paymentNoteBasicDto: npRes.data!,
        empenhoDto: empenhoRes.data!,
        financialPlanningBasicDto: pfRes.data ?? null,
        value: valorNum,
      };

      const result = modoEdicao && record
        ? await updatePaymentEmpenho(record.id, {
            paymentNote: { numeroNp: numeroNpNum, dataLiquidacao: npRes.data?.dataLiquidacao ?? '' },
            empenho: { numero: numeroEmpNum, ano: anoEmpNum },
            financialPlanning:
              numeroPFNum && anoPFNum && pfRes.data
                ? { numero: numeroPFNum, data: pfRes.data?.data ?? '' }
                : null,
            value: valorNum,
          })
        : await savePaymentEmpenho(payload);

      // Só confirma sucesso se o back-end realmente persistiu (result.data).
      if (result.data) {
        success('Vínculo salvo com sucesso!');
        onSuccess();
        onClose();
      } else {
        setError(result.errorMessage ?? 'Erro ao salvar vínculo.');
      }
    } catch (e: any) {
      setError(e?.response?.status === 429
        ? 'Muitas tentativas. Aguarde um minuto.'
        : 'Erro ao salvar vínculo.');
    } finally {
      setLoading(false);
    }
  }, [
    numeroNp, anoNp, numeroEmpenho, anoEmpenho, numeroPF, anoPF, valor,
    modoEdicao, record, onSuccess, onClose, success, toastError,
  ]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        modoEdicao ? 'Editar Vínculo' : modoVisualizacao ? 'Visualizar Vínculo' : 'Novo Vínculo'
      }
      size="md"
    >
      {error && <Alert variant="danger">{error}</Alert>}

      {modoVisualizacao && !!record && (
        <div className="space-y-3">
          <p className="text-[11px] uppercase tracking-wider font-bold text-ui-muted border-b border-ui-border pb-1">
            Nota de Pagamento
          </p>
          <Linha label="NP" valor={`nº ${record.paymentNoteBasicDto?.numeroNp ?? '—'}/${extractAno(record.paymentNoteBasicDto?.dataLiquidacao) ?? '—'}`} />
          <Linha label="Data liquidação" valor={record.paymentNoteBasicDto?.dataLiquidacao ?? '—'} />
          <Linha label="Empresa" valor={record.paymentNoteBasicDto?.empresa?.nome ?? '—'} />
          <Linha label="Doc. origem" valor={record.paymentNoteBasicDto?.docOrigin ?? '—'} />
          <Linha label="Valor NP" valor={record.paymentNoteBasicDto?.value != null ? formatCurrency(record.paymentNoteBasicDto.value) : '—'} />
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ui-muted">Status</span>
            <Badge variant={record.paymentNoteBasicDto?.status === 'PAGA' ? 'success' : record.paymentNoteBasicDto?.status === 'CANCELADA' ? 'danger' : 'warning'}>
              {record.paymentNoteBasicDto?.status ?? '—'}
            </Badge>
          </div>

          <p className="text-[11px] uppercase tracking-wider font-bold text-ui-muted border-b border-ui-border pb-1 pt-2">
            Vínculo
          </p>
          <Linha label="Valor do vínculo" valor={record.value != null ? formatCurrency(record.value) : '—'} />

          <p className="text-[11px] uppercase tracking-wider font-bold text-ui-muted border-b border-ui-border pb-1 pt-2">
            Empenho
          </p>
          <Linha label="Empenho" valor={`${record.empenhoDto?.numero ?? '—'}/${record.empenhoDto?.ano ?? '—'}`} />
          <Linha label="Plano interno" valor={record.empenhoDto?.internalPlan ?? '—'} />
          <Linha label="Natureza da despesa" valor={record.empenhoDto?.nature != null ? String(record.empenhoDto.nature) : '—'} />
          <Linha label="Fonte de origem" valor={record.empenhoDto?.fontDeOrigin ?? '—'} />

          {record.financialPlanningBasicDto && (
            <>
              <p className="text-[11px] uppercase tracking-wider font-bold text-ui-muted border-b border-ui-border pb-1 pt-2">
                Planejamento Financeiro
              </p>
              <Linha
                label="Planejamento"
                valor={`nº ${record.financialPlanningBasicDto.numero}/${extractAno(record.financialPlanningBasicDto.data) ?? '—'}`}
              />
              <Linha label="Data" valor={record.financialPlanningBasicDto.data ?? '—'} />
              <Linha label="Origem" valor={record.financialPlanningBasicDto.origin != null ? String(record.financialPlanningBasicDto.origin) : '—'} />
              <Linha label="Vinculação" valor={record.financialPlanningBasicDto.vinculation != null ? String(record.financialPlanningBasicDto.vinculation) : '—'} />
            </>
          )}
        </div>
      )}

      {modoVisualizacao && (
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="ghost" onClick={onClose}>
            Fechar
          </Button>
          {onEditar && (
            <Button variant="primary" onClick={onEditar}>
              Editar
            </Button>
          )}
        </div>
      )}

      {!modoVisualizacao && (
        <>
      <Field label="Número NP" required hint="Número da Nota de Pagamento">
        <Input
          type="number"
          value={numeroNp}
          onChange={(e) => setNumeroNp(e.target.value)}
          disabled={modoEdicao && !!record}
        />
      </Field>
      <Field label="Ano NP" required hint="Ano da Nota de Pagamento">
        <Input
          type="number"
          value={anoNp}
          onChange={(e) => setAnoNp(e.target.value)}
          disabled={modoEdicao && !!record}
        />
      </Field>
      <Field label="Número Empenho" required hint="Número do Empenho">
        <Input
          type="number"
          value={numeroEmpenho}
          onChange={(e) => setNumeroEmpenho(e.target.value)}
          disabled={modoEdicao && !!record}
        />
      </Field>
      <Field label="Ano Empenho" required hint="Ano do Empenho">
        <Input
          type="number"
          value={anoEmpenho}
          onChange={(e) => setAnoEmpenho(e.target.value)}
          disabled={modoEdicao && !!record}
        />
      </Field>
      <Field label="Número PF" hint="Número do Planejamento (opcional)">
        <Input
          type="number"
          value={numeroPF}
          onChange={(e) => setNumeroPF(e.target.value)}
        />
      </Field>
      <Field label="Ano PF" hint="Ano do Planejamento (opcional)">
        <Input
          type="number"
          value={anoPF}
          onChange={(e) => setAnoPF(e.target.value)}
        />
      </Field>
      <Field label="Valor" required hint="Valor do vínculo">
        <Input
          type="number"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
      </Field>

      {Object.keys(encontrados).length > 0 && (
        <div className="mt-4 p-3 rounded-ui-lg border border-ui-border bg-ui-surface-2">
          <p className="text-[11px] uppercase tracking-wider font-bold text-ui-muted mb-2">Validação:</p>
          {encontrados.np !== undefined && (
            <div className="flex items-center gap-2 text-xs">
              <span>NP:</span>
              <span className={`font-mono ${encontrados.np ? 'text-ui-success' : 'text-ui-danger'}`}>
                {encontrados.np ? '✓' : '✗'}
              </span>
            </div>
          )}
          {encontrados.empenho !== undefined && (
            <div className="flex items-center gap-2 text-xs">
              <span>Empenho:</span>
              <span className={`font-mono ${encontrados.empenho ? 'text-ui-success' : 'text-ui-danger'}`}>
                {encontrados.empenho ? '✓' : '✗'}
              </span>
            </div>
          )}
          {encontrados.pf !== undefined && (
            <div className="flex items-center gap-2 text-xs">
              <span>PF:</span>
              <span className={`font-mono ${encontrados.pf ? 'text-ui-success' : 'text-ui-danger'}`}>
                {encontrados.pf ? '✓' : '✗'}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          variant="primary"
          onClick={handleSalvar}
          loading={loading}
        >
          {modoEdicao ? 'Salvar alterações' : 'Criar vínculo'}
        </Button>
      </div>
        </>
      )}
    </Drawer>
  );
}

/** Linha de dado somente leitura no modo de visualização. */
function Linha({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] uppercase tracking-wider text-ui-muted">{label}</span>
      <span className="font-mono text-ui-text">{valor}</span>
    </div>
  );
}

export default VinculoDrawer;
