import { useState, useCallback } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { buildGroups } from '../../lib/darf';
import type { PaymentNoteVinculacaoDto } from '../../../types';
import { getPaymentEmpenhoByMesAno } from '../../../services/api';
import { formatCurrency, formatCNPJ } from '../../../lib/utils';

/** Componente para renderizar uma empresa dentro de um grupo DARF.
 * Cada empresa vira um "bloco" separado: linha vazia + borda dupla antes. */
function EmpresaLinhas({
  emp,
  NUM_COLS,
  hasCsll,
  hasCofins,
  hasPis,
  hasRetAgr,
  hasDarfCol,
  isFirst = false,
}: {
  emp: any;
  NUM_COLS: number;
  hasCsll: boolean;
  hasCofins: boolean;
  hasPis: boolean;
  hasRetAgr: boolean;
  hasDarfCol: boolean;
  isFirst?: boolean;
}) {
  return (
    <>
      {!isFirst && (
        <tr aria-hidden="true" className="bg-ui-bg">
          <td colSpan={NUM_COLS} className="p-1.5 border-0" />
        </tr>
      )}
      <tr key={`emp-${emp.cnpj}`} className={`${isFirst ? 'border-t' : 'border-t-2'} border-ui-border-strong bg-ui-surface-2`}>
        <td colSpan={NUM_COLS} className="px-3 py-2.5">
          <span
            title={emp.nome}
            className="inline-block max-w-[340px] truncate align-bottom text-ui-primary font-bold text-[12px] uppercase tracking-wide"
          >
            {emp.nome}
          </span>
          <span className="text-ui-muted font-mono text-[11px] ml-2">{formatCNPJ(emp.cnpj)}</span>
        </td>
      </tr>
      {emp.rows.map((row: any) => (
        <tr key={`${row.np.numeroNp}-${row.item.id || row.item.description || 'item'}`} className="border-b border-ui-border/50">
          <td className="px-3 py-1.5 text-left text-ui-text">{formatCNPJ(row.empresaBeneficiaria.cnpj)}</td>
          <td className="px-3 py-1.5 text-left text-ui-text">{row.empresaBeneficiaria.nome}</td>
          <td className="px-3 py-1.5 text-right text-ui-text">{row.np.numeroNp}</td>
          <td className="px-3 py-1.5 text-right text-ui-text font-mono">{formatCurrency(row.np.value)}</td>
          <td className="px-3 py-1.5 text-right text-ui-text font-mono">{formatCurrency(row.item.value)}</td>
          <td className="px-3 py-1.5 text-right text-ui-text font-mono">{formatCurrency(row.calc.reduce((s: number, c: any) => c.taxType === 'IR' ? s + c.amount : s, 0))}</td>
          {hasCsll && <td className="px-3 py-1.5 text-right text-ui-text font-mono">{formatCurrency(row.calc.reduce((s: number, c: any) => c.taxType === 'CSLL' ? s + c.amount : s, 0))}</td>}
          {hasCofins && <td className="px-3 py-1.5 text-right text-ui-text font-mono">{formatCurrency(row.calc.reduce((s: number, c: any) => c.taxType === 'COFINS' ? s + c.amount : s, 0))}</td>}
          {hasPis && <td className="px-3 py-1.5 text-right text-ui-text font-mono">{formatCurrency(row.calc.reduce((s: number, c: any) => c.taxType === 'PIS_PASEP' ? s + c.amount : s, 0))}</td>}
          {hasRetAgr && <td className="px-3 py-1.5 text-right text-ui-text font-mono">{formatCurrency(row.calc.reduce((s: number, c: any) => ['CSLL', 'COFINS', 'PIS_PASEP'].includes(c.taxType) ? s + c.amount : s, 0))}</td>}
          {hasDarfCol && <td className="px-3 py-1.5 text-right text-ui-text font-mono">{formatCurrency(row.calc.reduce((s: number, c: any) => c.taxType === 'DARF' ? s + c.amount : s, 0))}</td>}
        </tr>
      ))}
      {/* Subtotal: label cobre as 3 colunas de identificação; cada valor cai
          exatamente embaixo da sua coluna do cabeçalho (padrão da v1). */}
      <tr className="bg-ui-surface-2 border-t border-dashed border-ui-border-strong">
        <td colSpan={3} className="px-3 py-2 text-[11px] uppercase tracking-wider text-ui-muted font-bold">Subtotal — {emp.nome}</td>
        <td className="px-3 py-1.5 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(emp.totalBruto)}</td>
        <td className="px-3 py-1.5 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(emp.totalBaseCalculo)}</td>
        <td className="px-3 py-1.5 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(emp.totalIr)}</td>
        {hasCsll && <td className="px-3 py-1.5 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(emp.totalCsll)}</td>}
        {hasCofins && <td className="px-3 py-1.5 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(emp.totalCofins)}</td>}
        {hasPis && <td className="px-3 py-1.5 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(emp.totalPis)}</td>}
        {hasRetAgr && <td className="px-3 py-1.5 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(emp.totalRetAgr)}</td>}
        {hasDarfCol && <td className="px-3 py-1.5 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(emp.totalDarf)}</td>}
      </tr>
    </>
  );
}

/** Tela de DARF Mensal (§8.9, D-10). */
function Darf() {
  const [mes, setMes] = useState('');
  // Ano vem por padrão como o ano corrente (ex.: 2026); o usuário pode trocar.
  const [ano, setAno] = useState(() => String(new Date().getFullYear()));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<PaymentNoteVinculacaoDto[]>([]);
  const [searched, setSearched] = useState(false);
  const [totalElements, setTotalElements] = useState(0);

  const fetchDarf = useCallback(async () => {
    const mesNum = parseInt(mes, 10);
    const anoNum = parseInt(ano, 10);
    if (!mesNum || mesNum < 1 || mesNum > 12) {
      setError('Selecione um mês válido.');
      return;
    }
    if (!anoNum || anoNum < 1900 || anoNum > 2100) {
      setError('Informe um ano válido.');
      return;
    }
    setLoading(true);
    setError(null);
    const result = await getPaymentEmpenhoByMesAno(mesNum, anoNum, 0, 200);
    if (result.data) {
      setResults(result.data.content);
      setSearched(true);
      setTotalElements(result.data.totalElements ?? 0);
    } else {
      setError(result.errorMessage ?? 'Erro ao buscar relatório DARF.');
      setSearched(false);
    }
    setLoading(false);
  }, [mes, ano]);

  const groups = buildGroups(results);

  const totalNps = new Set(results.map(r => r.numeroNp)).size;
  const totalGrupos = groups.length;
  const totalImpostos = groups.reduce((s, g) => s + g.totalImpostos, 0);
  const totalBruto = groups.reduce((s, g) => s + g.totalBruto, 0);
  const totalBaseCalculo = groups.reduce((s, g) => s + g.totalBaseCalculo, 0);

  const mesNum = parseInt(mes, 10);
  const anoNum = parseInt(ano, 10);

  const temResultado = mesNum && anoNum;

  const hasCsll = groups.some(g => g.empresas.some(e => e.totalCsll > 0));
  const hasCofins = groups.some(g => g.empresas.some(e => e.totalCofins > 0));
  const hasPis = groups.some(g => g.empresas.some(e => e.totalPis > 0));
  const hasRetAgr = groups.some(g => g.empresas.some(e => e.totalRetAgr > 0));
  const hasDarfCol = groups.some(g => g.empresas.some(e => e.totalDarf > 0));
  const NUM_COLS = 6 + (hasCsll ? 1 : 0) + (hasCofins ? 1 : 0) + (hasPis ? 1 : 0) + (hasRetAgr ? 1 : 0) + (hasDarfCol ? 1 : 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="DARF Mensal"
        description="Relatório de Impostos Retidos por Mês/Ano de Pagamento"
      />

      <div className="rounded-ui-lg border border-ui-border bg-ui-surface shadow-ui-sm p-5 mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="flex items-center gap-1 mb-1 text-[11px] uppercase tracking-wider font-bold text-ui-muted">
              Mês
            </label>
            <select
              value={mes}
              onChange={e => setMes(e.target.value)}
              className="w-full rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
            >
              <option value="">Selecione o mês</option>
              {['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'].map((m, i) => (
                <option key={i} value={String(i + 1)}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="flex items-center gap-1 mb-1 text-[11px] uppercase tracking-wider font-bold text-ui-muted">
              Ano
            </label>
            <input
              type="number"
              min="1900"
              max="2100"
              value={ano}
              onChange={e => setAno(e.target.value)}
              className="w-full rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
            />
          </div>
          <Button variant="primary" size="md" loading={loading} onClick={fetchDarf} className="mb-0.5">
            🔍 Gerar Relatório
          </Button>
        </div>
        {error && (
          <div className="mt-3 p-3 rounded-ui-lg bg-ui-danger-soft border border-ui-danger text-ui-danger text-sm">
            {error}
          </div>
        )}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
            <p className="text-ui-muted text-sm tracking-wider uppercase">Gerando relatório DARF...</p>
          </div>
        </div>
      )}

      {!searched && !loading && (
        <EmptyState
          title="Selecione mês e ano"
          hint="Escolha o período e clique em Gerar Relatório para ver os impostos retidos (DARF)."
        />
      )}

      {searched && !loading && temResultado && results.length === 0 && (
        <EmptyState
          title="Nenhum vínculo encontrado"
          hint={error || 'Não há vínculos para o período selecionado.'}
        />
      )}

      {searched && !loading && temResultado && results.length > 0 && (
        <>
          {totalElements > results.length && (
            <div className="p-3 rounded-ui-lg bg-ui-warning-soft border border-ui-warning text-ui-warning text-sm">
              D-10: Exibindo {results.length} de {totalElements} notas — o relatório está incompleto.
            </div>
          )}
          <div className="rounded-ui-lg border border-ui-border bg-ui-surface shadow-ui-sm p-5">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="text-center">
                <p className="text-[11px] uppercase tracking-wider text-ui-muted mb-1">Total de Notas</p>
                <p className="text-ui-primary font-black text-2xl">{totalNps}</p>
              </div>
              <div className="text-center">
                <p className="text-[11px] uppercase tracking-wider text-ui-muted mb-1">Grupos (Cód. Receita)</p>
                <p className="text-ui-primary font-black text-2xl">{totalGrupos}</p>
              </div>
              <div className="text-center">
                <p className="text-[11px] uppercase tracking-wider text-ui-muted mb-1">Valor Bruto</p>
                <p className="text-ui-primary font-black text-lg">{formatCurrency(totalBruto)}</p>
              </div>
              <div className="text-center">
                <p className="text-[11px] uppercase tracking-wider text-ui-muted mb-1">Base de Cálculo</p>
                <p className="text-ui-primary font-black text-lg">{formatCurrency(totalBaseCalculo)}</p>
              </div>
              <div className="text-center">
                <p className="text-[11px] uppercase tracking-wider text-ui-muted mb-1">Soma dos Impostos</p>
                <p className="text-ui-primary font-black text-lg">{formatCurrency(totalImpostos)}</p>
              </div>
            </div>
          </div>
          <div className="rounded-ui-lg border border-ui-border bg-ui-surface shadow-ui-sm p-4">
            <p className="text-[11px] uppercase tracking-wider text-ui-muted mb-3 font-bold">Prévia — Totais por Código de Receita</p>
            <div className="space-y-1.5">
              {groups.map((g, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-ui-primary font-black font-mono text-sm w-14 shrink-0">
                    {g.codigoReceita ?? 'S/C'}
                  </span>
                  <div className="flex-1 border-b border-dotted border-ui-border mx-1" />
                  <span className="text-ui-primary font-bold text-sm">{formatCurrency(g.totalImpostos)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-6">
            {groups.map((g, gIdx) => {
              return (
                <div key={`grupo-${gIdx}`} className="rounded-ui-lg border border-ui-border bg-ui-surface shadow-ui-sm overflow-hidden">
                  <div className="px-4 py-3 bg-ui-surface-2 border-b border-ui-border">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <span className="text-ui-muted text-[11px] uppercase tracking-wider font-bold">Cód. Receita</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-ui-primary-soft border border-ui-primary/40 text-ui-primary font-black font-mono text-sm">
                            {g.codigoReceita ?? '—'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-ui-muted">
                          <span className="uppercase tracking-wider">Qnt. NPs</span>
                          <span className="text-ui-primary font-bold">{g.qtdNps}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-ui-muted">
                          <span className="uppercase tracking-wider">Valor Total:</span>
                          <span className="text-ui-primary font-bold">{formatCurrency(g.totalImpostos)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-full border-collapse text-ui-text text-[13px]">
                      <thead className="border-b border-ui-border bg-ui-surface-2">
                        <tr className="border-b border-ui-border bg-ui-surface-2 sticky top-0 z-10">
                          <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wider font-bold text-ui-muted">CNPJ</th>
                          <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wider font-bold text-ui-muted">Beneficiário</th>
                          <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wider font-bold text-ui-muted">Nº NP</th>
                          <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wider font-bold text-ui-muted">Valor Bruto</th>
                          {/* Base de cálculo do item (mesma coluna "Base Cálc." da v1) */}
                          <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wider font-bold text-ui-muted">Base Cálc.</th>
                          <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wider font-bold text-ui-muted">IR</th>
                          {hasCsll && <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wider font-bold text-ui-muted">CSLL</th>}
                          {hasCofins && <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wider font-bold text-ui-muted">COFINS</th>}
                          {hasPis && <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wider font-bold text-ui-muted">PIS/PASEP</th>}
                          {hasRetAgr && <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wider font-bold text-ui-muted">Ret. Agr.</th>}
                          {hasDarfCol && <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wider font-bold text-ui-muted">DARF</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {g.empresas.map((emp, empIdx) => (
                          <EmpresaLinhas
                            key={emp.cnpj}
                            emp={emp}
                            NUM_COLS={NUM_COLS}
                            hasCsll={hasCsll}
                            hasCofins={hasCofins}
                            hasPis={hasPis}
                            hasRetAgr={hasRetAgr}
                            hasDarfCol={hasDarfCol}
                            isFirst={empIdx === 0}
                          />
                        ))}
                        <tr className="bg-ui-surface-2 border-t-2 border-ui-primary/40">
                          <td colSpan={3} className="px-3 py-2 text-[11px] uppercase tracking-wider text-ui-primary font-black">Total Geral — Cód. {g.codigoReceita ?? '—'}</td>
                          <td className="px-3 py-2 text-right text-ui-primary font-bold text-xs font-mono">{formatCurrency(g.totalBruto)}</td>
                          <td className="px-3 py-2 text-right text-ui-primary font-bold text-xs font-mono">{formatCurrency(g.totalBaseCalculo)}</td>
                          <td className="px-3 py-2 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(g.empresas.reduce((s: number, e: any) => s + e.totalIr, 0))}</td>
                          {hasCsll && <td className="px-3 py-2 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(g.empresas.reduce((s: number, e: any) => s + e.totalCsll, 0))}</td>}
                          {hasCofins && <td className="px-3 py-2 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(g.empresas.reduce((s: number, e: any) => s + e.totalCofins, 0))}</td>}
                          {hasPis && <td className="px-3 py-2 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(g.empresas.reduce((s: number, e: any) => s + e.totalPis, 0))}</td>}
                          {hasRetAgr && <td className="px-3 py-2 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(g.empresas.reduce((s: number, e: any) => s + e.totalRetAgr, 0))}</td>}
                          {hasDarfCol && <td className="px-3 py-2 text-right text-ui-text font-bold text-xs font-mono">{formatCurrency(g.empresas.reduce((s: number, e: any) => s + e.totalDarf, 0))}</td>}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default Darf;
