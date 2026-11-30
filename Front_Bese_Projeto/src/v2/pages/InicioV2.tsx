import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllPaymentEmpenhos } from '../../services/api';
import { getPaymentEmpenhoSemPlanejamento, countNpByStatus, NP_STATUS_CHANGED_EVENT } from '../../services/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { formatCurrency } from '../../lib/utils';
import type { PaymentNoteEmpenhoDto } from '../../types';

/** Extrai o ano de uma data (dd/MM/yyyy ou yyyy-MM-dd). */
function extractAno(data: string | undefined): number {
  if (!data) return new Date().getFullYear();
  const partes = data.includes('/') ? data.split('/') : data.split('-');
  const ano = data.includes('/') ? partes[partes.length - 1] : partes[0];
  return parseInt(ano, 10) || new Date().getFullYear();
}

/** Página Início da v2 (D-14): tiles, atalhos e últimos 5 vínculos. */
export default function InicioV2() {
  const navigate = useNavigate();
  const [totalVinculos, setTotalVinculos] = useState<number | null>(null);
  const [pfnrTotal, setPfnrTotal] = useState<number | null>(null);
  const [aPagarTotal, setAPagarTotal] = useState<number | null>(null);
  const [ultimosVinculos, setUltimosVinculos] = useState<PaymentNoteEmpenhoDto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    let reqCount = 0;

    async function carregar() {
      setCarregando(true);
      try {
        // Requisição 1: total de vínculos
        const r1 = await getAllPaymentEmpenhos(0, 1);
        reqCount++;
        if (!cancelado && r1.data) {
          setTotalVinculos(r1.data.totalElements ?? 0);
        }

        // Requisição 2: pendências PFNR
        const r2 = await getPaymentEmpenhoSemPlanejamento(0, 1);
        reqCount++;
        if (!cancelado && r2.data) {
          setPfnrTotal(r2.data.totalElements ?? 0);
        }

        // Requisição 3: notas com status A_PAGAR (badge do menu + card)
        const r3 = await countNpByStatus('A_PAGAR');
        reqCount++;
        if (!cancelado && r3.data) {
          setAPagarTotal(r3.data.total);
        }

        // Requisição 4: últimos 5 vínculos
        const r4 = await getAllPaymentEmpenhos(0, 5);
        reqCount++;
        if (!cancelado && r4.data) {
          setUltimosVinculos(r4.data.content ?? []);
        }

        if (!cancelado) setCarregando(false);
      } catch (e: any) {
        if (!cancelado) {
          setErro(e?.response?.status === 429
            ? 'Muitas tentativas. Aguarde um minuto.'
            : 'Erro ao carregar o início.');
          setCarregando(false);
        }
      }
    }

    carregar();

    // Atualiza o card de A_PAGAR quando uma NP é criada/atualizada em outra tela
    const onNpChanged = () => {
      countNpByStatus('A_PAGAR').then((r) => {
        if (!cancelado && r.data) setAPagarTotal(r.data.total);
      });
    };
    window.addEventListener(NP_STATUS_CHANGED_EVENT, onNpChanged);
    return () => {
      cancelado = true;
      window.removeEventListener(NP_STATUS_CHANGED_EVENT, onNpChanged);
    };
  }, []);

  const atalhos = [
    { label: 'Nova Nota de Pagamento', path: '/v2/notas', icon: '+' },
    { label: 'Novo Vínculo', path: '/v2/vinculos', icon: '+' },
    { label: 'DARF Mensal', path: '/v2/relatorios/darf', icon: '+' },
  ];

  return (
    <div className="space-y-6">
      {/* Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 text-center">
          <p className="text-[11px] uppercase tracking-wider text-ui-muted">Total de Vínculos</p>
          <p className="text-3xl font-bold text-ui-text">
            {totalVinculos === null ? (carregando ? '—' : '0') : totalVinculos}
          </p>
        </Card>
        <Card className="p-5 text-center">
          <p className="text-[11px] uppercase tracking-wider text-ui-muted">Pendências PF (PFNR)</p>
          <div className="flex items-center justify-center gap-2">
            <span className="text-3xl font-bold text-ui-text">
              {pfnrTotal === null ? (carregando ? '—' : '0') : pfnrTotal}
            </span>
            {pfnrTotal != null && pfnrTotal > 0 && (
              <Badge variant="danger" className="text-[11px]">{pfnrTotal}</Badge>
            )}
          </div>
        </Card>
        {/* Card destaque: notas A_PAGAR — clicável leva às Notas de Pagamento */}
        <button
          type="button"
          onClick={() => navigate('/v2/notas')}
          title="Ver Notas de Pagamento"
          className="rounded-ui-lg border border-ui-border bg-ui-surface shadow-ui-sm p-5 text-center transition-colors hover:border-ui-warning hover:bg-ui-warning-soft/60 focus-visible:ring-2 focus-visible:ring-ui-ring"
        >
          <p className="text-[11px] uppercase tracking-wider text-ui-muted">Notas a Pagar (A_PAGAR)</p>
          <div className="flex items-center justify-center gap-2">
            <span className={`text-3xl font-bold ${aPagarTotal != null && aPagarTotal > 0 ? 'text-ui-warning' : 'text-ui-text'}`}>
              {aPagarTotal === null ? (carregando ? '—' : '0') : aPagarTotal}
            </span>
            {aPagarTotal != null && aPagarTotal > 0 && (
              <Badge variant="warning" className="text-[11px]">{aPagarTotal}</Badge>
            )}
          </div>
          <p className="mt-1 text-[11px] text-ui-primary">Ir para Notas de Pagamento →</p>
        </button>
        <Card className="p-5 text-center">
          <p className="text-[11px] uppercase tracking-wider text-ui-muted">Últimos Vínculos</p>
          <p className="text-3xl font-bold text-ui-text">
            {ultimosVinculos.length}
          </p>
        </Card>
      </div>

      {/* Erro */}
      {erro && (
        <div className="p-4 rounded-ui-lg bg-ui-danger-soft border border-ui-danger text-ui-danger text-sm">
          {erro}
        </div>
      )}

      {/* Atalhos */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Card className="flex-1 p-4">
          <p className="text-[11px] uppercase tracking-wider font-bold text-ui-muted mb-3">Atalhos Rápidos</p>
          <div className="flex flex-col gap-2">
            {atalhos.map((a) => (
              <button
                key={a.path}
                onClick={() => navigate(a.path, { replace: true })}
                className="w-full text-left rounded-ui-md px-3.5 py-2.5 border border-ui-border text-[15px] text-ui-text transition-colors hover:border-ui-border-strong hover:bg-ui-surface-2"
              >
                <span className="mr-2">{a.icon}</span> {a.label}
              </button>
            ))}
          </div>
        </Card>

        {/* Últimos vínculos */}
        <Card className="flex-1 p-4">
          <p className="text-[11px] uppercase tracking-wider font-bold text-ui-muted mb-3">Últimos Vínculos</p>
          {carregando && (
            <div className="flex gap-4">
              <div className="h-8 w-32 bg-ui-surface-2 rounded animate-pulse" />
              <div className="h-8 w-48 bg-ui-surface-2 rounded animate-pulse" />
            </div>
          )}
          {!carregando && ultimosVinculos.length === 0 && (
            <p className="text-xs text-ui-muted text-center">Nenhum vínculo encontrado.</p>
          )}
          {!carregando && ultimosVinculos.length > 0 && (
            <ul className="space-y-2">
              {ultimosVinculos.map((v, i) => (
                <li key={v.id ?? i}>
                  <button
                    onClick={() =>
                      navigate(
                        `/v2/notas?abrir=${v.paymentNoteBasicDto?.numeroNp ?? 0}-${extractAno(v.paymentNoteBasicDto?.dataLiquidacao)}`,
                        { replace: true }
                      )
                    }
                    className="w-full flex justify-between rounded-ui-md px-2 py-1.5 text-xs text-ui-muted hover:bg-ui-surface-2 hover:text-ui-text transition-colors"
                  >
                    <span>
                      NP {v.paymentNoteBasicDto?.numeroNp ?? '—'}
                      {v.empenhoDto ? ` · Emp. ${v.empenhoDto.numero ?? '—'}/${v.empenhoDto.ano ?? '—'}` : ''}
                    </span>
                    <span className="font-mono text-ui-text">
                      {v.value != null ? formatCurrency(v.value) : '—'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
