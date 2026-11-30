import { useState, useCallback, useEffect } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { EmptyState } from '../../components/EmptyState';
import { AssociarPFDrawer } from './AssociarPFDrawer';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import type { PaymentNoteEmpenhoBasicDto } from '../../../types';
import { getPaymentEmpenhoSemPlanejamento } from '../../../services/api';
import { formatCurrency } from '../../../lib/utils';

/** Normalizador tolerante: paymentNote/paymentNoteBasicDto, empenho/empenhoDto (§8.3). */
function normalizarVinculo(raw: any): PaymentNoteEmpenhoBasicDto {
  const np = raw.paymentNoteBasicDto ?? raw.paymentNote ?? {};
  const empenho = raw.empenhoDto ?? raw.empenho ?? {};
  return {
    id: raw.id,
    paymentNoteBasicDto: {
      numeroNp: np.numeroNp ?? 0,
      dataLiquidacao: np.dataLiquidacao ?? '',
      empresa: np.empresa,
    },
    empenhoDto: {
      numero: empenho.numero ?? 0,
      ano: empenho.ano ?? 0,
    },
    financialPlanningBasicDto: raw.financialPlanningBasicDto ?? null,
    value: raw.value ?? 0,
  } as PaymentNoteEmpenhoBasicDto;
}

/** Tela de Pendências (PFNR) — vínculos sem Planejamento Financeiro associado (§8.3). */
export default function Pendencias() {
  const [associarOpen, setAssociarOpen] = useState(false);
  const [vinculoSelecionado, setVinculoSelecionado] = useState<PaymentNoteEmpenhoBasicDto | null>(null);
  const [data, setData] = useState<PaymentNoteEmpenhoBasicDto[]>([]);
  const [pageNumber, setPageNumber] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const PAGE_SIZE = 20;

  const loadPage = useCallback(
    async (page: number) => {
      setLoading(true);
      setError(null);
      const result = await getPaymentEmpenhoSemPlanejamento(page, PAGE_SIZE);
      if (result.data) {
        const normalizado = result.data.content.map(normalizarVinculo);
        setData(normalizado);
        setPageNumber(result.data.pageNumber);
        setTotalElements(result.data.totalElements);
        setTotalPages(result.data.totalPages);
      } else {
        setError(result.errorMessage ?? 'Erro ao carregar lista.');
      }
      setLoading(false);
    },
    []
  );

  // Carrega a página 0 ao montar
  useEffect(() => {
    loadPage(0);
  }, [loadPage]);

  const handleAssociarPF = useCallback((v: PaymentNoteEmpenhoBasicDto) => {
    setVinculoSelecionado(v);
    setAssociarOpen(true);
  }, []);

  const handleSucesso = useCallback(() => {
    loadPage(pageNumber);
    setAssociarOpen(false);
    setVinculoSelecionado(null);
  }, [loadPage, pageNumber]);

  const columns = [
    {
      key: 'np',
      label: 'NP',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        `${row.paymentNoteBasicDto?.numeroNp ?? '—'}`,
    },
    {
      key: 'dataLiq',
      label: 'Data Liq.',
      render: (row: PaymentNoteEmpenhoBasicDto) => row.paymentNoteBasicDto?.dataLiquidacao ?? '—',
    },
    {
      key: 'empresa',
      label: 'Empresa',
      render: (row: PaymentNoteEmpenhoBasicDto) => row.paymentNoteBasicDto?.empresa?.nome ?? '—',
    },
    {
      key: 'valor',
      label: 'Valor NP',
      numeric: true,
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.paymentNoteBasicDto?.value
          ? formatCurrency(row.paymentNoteBasicDto.value)
          : '—',
    },
    {
      key: 'empenho',
      label: 'Empenho',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        `${row.empenhoDto?.numero ?? '—'}/${row.empenhoDto?.ano ?? '—'}`,
    },
    {
      key: 'acao',
      label: 'Ação',
      render: (row: PaymentNoteEmpenhoBasicDto) => (
        <Button
          variant="ghost"
          size="sm"
          className="text-[13px]"
          onClick={(e) => {
            e.stopPropagation();
            handleAssociarPF(row);
          }}
        >
          Associar PF
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}

      <PageHeader
        title="Pendências de PF (PFNR)"
        description="Vínculos sem Planejamento Financeiro associado — associar um Planejamento para regularizar"
      />

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
        </div>
      )}

      {!loading && data.length === 0 && !error && (
        <EmptyState
          title="Sem pendências de PFNR"
          hint="Todos os vínculos possuem PF associado. Não há pendências de PFNR no momento."
          actionLabel="+ Novo Vínculo"
          onAction={() => {}}
        />
      )}

      {!loading && data.length > 0 && (
        <>
          <DataTable
            columns={columns}
            data={data}
            density="comfortable"
            onRowClick={(row: PaymentNoteEmpenhoBasicDto) => {
              handleAssociarPF(row);
            }}
          />
          <Pagination
            pageNumber={pageNumber}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={loadPage}
            loading={loading}
            pageSize={PAGE_SIZE}
          />
        </>
      )}

      {associarOpen && vinculoSelecionado && (
        <AssociarPFDrawer
          isOpen={associarOpen}
          record={vinculoSelecionado}
          onClose={() => {
            setAssociarOpen(false);
            setVinculoSelecionado(null);
          }}
          onSuccess={handleSucesso}
        />
      )}
    </div>
  );
}
