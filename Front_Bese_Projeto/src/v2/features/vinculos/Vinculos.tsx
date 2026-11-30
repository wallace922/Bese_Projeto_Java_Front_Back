import { useState, useCallback, useEffect } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { VinculoDrawer } from './VinculoDrawer';
import type { PaymentNoteEmpenhoBasicDto } from '../../../types';
import { getAllPaymentEmpenhos } from '../../../services/api';

/** Tela de Vínculos — NP × Empenho (§8.5). */
export default function Vinculos() {
  const [vinculos, setVinculos] = useState<PaymentNoteEmpenhoBasicDto[]>([]);
  const [pageNumber, setPageNumber] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'novo' | 'editar'>('novo');
  const [drawerRecord, setDrawerRecord] = useState<PaymentNoteEmpenhoBasicDto | null>(null);
  const [termoBusca, setTermoBusca] = useState('');

  const PAGE_SIZE = 50;

  const loadPage = useCallback(
    async (page: number) => {
      setLoading(true);
      setError(null);
      const result = await getAllPaymentEmpenhos(page, PAGE_SIZE);
      if (result.data) {
        const data = result.data.content as PaymentNoteEmpenhoBasicDto[];
        const filtrado = termoBusca
          ? data.filter(
              (v) =>
                v.paymentNoteBasicDto?.numeroNp?.toString().includes(termoBusca) ||
                v.empenhoDto?.numero?.toString().includes(termoBusca) ||
                v.empenhoDto?.ano?.toString().includes(termoBusca) ||
                v.paymentNoteBasicDto?.empresa?.nome?.toLowerCase().includes(termoBusca.toLowerCase())
            )
          : data;
        setVinculos(filtrado);
        setPageNumber(result.data.pageNumber);
        setTotalElements(result.data.totalElements);
        setTotalPages(result.data.totalPages);
      } else {
        setError(result.errorMessage ?? 'Erro ao carregar lista.');
      }
      setLoading(false);
    },
    [termoBusca, PAGE_SIZE],
  );

  // Carrega a página 0 ao montar
  useEffect(() => {
    loadPage(0);
  }, [loadPage]);

  const handleNovo = () => {
    setDrawerMode('novo');
    setDrawerRecord(null);
    setDrawerOpen(true);
  };

  const handleSucesso = () => {
    setDrawerOpen(false);
    setDrawerRecord(null);
    loadPage(pageNumber);
  };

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
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.paymentNoteBasicDto?.dataLiquidacao ?? '—',
    },
    {
      key: 'empresa',
      label: 'Empresa',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.paymentNoteBasicDto?.empresa?.nome ?? '—',
    },
    {
      key: 'valorNp',
      label: 'Valor NP',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.paymentNoteBasicDto?.value?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) ?? '—',
    },
    {
      key: 'valorVinculo',
      label: 'Valor Vínculo',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.value?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) ?? '—',
    },
    {
      key: 'empenho',
      label: 'Empenho',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        `${row.empenhoDto?.numero ?? '—'}/${row.empenhoDto?.ano ?? '—'}`,
    },
    {
      key: 'pf',
      label: 'PF',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.financialPlanningBasicDto
          ? `#${row.financialPlanningBasicDto.numero}`
          : '—',
    },
    {
      key: 'status',
      label: 'Status NP',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.paymentNoteBasicDto?.status ?? '—',
    },
    {
      key: 'acoes',
      label: 'Ações',
      render: () => 'Editar | Excluir',
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vínculos"
        description="Associação de Notas de Pagamento a Empenhos e Planejamentos"
        actions={
          <Button variant="primary" onClick={handleNovo} disabled={loading}>
            + Novo Vínculo
          </Button>
        }
      />

      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Filtrar nesta página (NP, empresa, empenho, PF)..."
          value={termoBusca}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setTermoBusca(e.target.value)
          }
          className="w-full rounded-ui-md px-3.5 py-2.5 border border-ui-border bg-ui-surface text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40"
        />
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      )}

      {!loading && vinculos.length === 0 && (
        <EmptyState
          title="Nenhum vínculo encontrado"
          hint={error || 'Não há vínculos cadastrados.'}
          actionLabel="+ Novo vínculo"
          onAction={handleNovo}
        />
      )}

      {!loading && vinculos.length > 0 && (
        <>
          <DataTable
            columns={columns}
            data={vinculos}
            density="compact"
          />
          <Pagination
            pageNumber={pageNumber}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={setPageNumber}
            loading={loading}
          />
        </>
      )}

      {drawerOpen && (
        <VinculoDrawer
          isOpen={drawerOpen}
          mode={drawerMode}
          record={drawerRecord}
          onClose={() => {
            setDrawerOpen(false);
            setDrawerRecord(null);
          }}
          onSuccess={handleSucesso}
        />
      )}
    </div>
  );
}
