import { useState, useCallback, useEffect } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ActionIcon, EditIcon, DeleteIcon, ViewIcon } from '../../components/ActionIcon';
import { Badge } from '../../components/Badge';
import { Alert } from '../../components/Alert';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { VinculoDrawer } from './VinculoDrawer';
import type { PaymentNoteEmpenhoBasicDto } from '../../../types';
import { getAllPaymentEmpenhos, deletePaymentEmpenho } from '../../../services/api';
import { formatCurrency, extractAno } from '../../../lib/utils';

/** Status badge com cor semântica. */
function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
    PAGA: 'success',
    A_PAGAR: 'warning',
    CANCELADA: 'danger',
  };
  const variant = variants[status] ?? 'default';
  return <Badge variant={variant}>{status}</Badge>;
}

/** Tela de Vínculos — NP × Empenho (§8.5). */
export default function Vinculos() {
  const [vinculos, setVinculos] = useState<PaymentNoteEmpenhoBasicDto[]>([]);
  const [pageNumber, setPageNumber] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'novo' | 'editar' | 'ver'>('novo');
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

  const handleEditar = (row: PaymentNoteEmpenhoBasicDto) => {
    setDrawerMode('editar');
    setDrawerRecord(row);
    setDrawerOpen(true);
  };

  /** Clicar na linha (ou no ícone de olho) abre o drawer com TODOS os dados do vínculo. */
  const handleVer = (row: PaymentNoteEmpenhoBasicDto) => {
    setDrawerMode('ver');
    setDrawerRecord(row);
    setDrawerOpen(true);
  };

  const [excluindo, setExcluindo] = useState<PaymentNoteEmpenhoBasicDto | null>(null);
  const [excluindoLoading, setExcluindoLoading] = useState(false);

  const handleExcluir = (row: PaymentNoteEmpenhoBasicDto) => {
    setExcluindo(row);
  };

  const confirmarExclusao = async () => {
    if (!excluindo?.id) return;
    setExcluindoLoading(true);
    const result = await deletePaymentEmpenho(excluindo.id);
    setExcluindoLoading(false);
    setExcluindo(null);
    if (result.status === 200 || result.status === 204) {
      loadPage(pageNumber);
    } else {
      setError(result.errorMessage ?? 'Erro ao excluir vínculo.');
    }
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
      render: (row: PaymentNoteEmpenhoBasicDto) => {
        const np = row.paymentNoteBasicDto;
        const ano = extractAno(np?.dataLiquidacao);
        return `NP nº ${np?.numeroNp ?? '—'}${ano != null ? `/${ano}` : ''}`;
      },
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
      numeric: true,
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.paymentNoteBasicDto?.value
          ? formatCurrency(row.paymentNoteBasicDto.value)
          : '—',
    },
    {
      key: 'valorVinculo',
      label: 'Valor Vínculo',
      numeric: true,
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.value ? formatCurrency(row.value) : '—',
    },
    {
      key: 'empenho',
      label: 'Empenho',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        `${row.empenhoDto?.numero ?? '—'}/${row.empenhoDto?.ano ?? '—'}`,
    },
    {
      key: 'natureza',
      label: 'Natureza',
      render: (row: PaymentNoteEmpenhoBasicDto) =>
        row.empenhoDto?.nature != null ? String(row.empenhoDto.nature) : '—',
    },
    {
      key: 'pf',
      label: 'Planejamento',
      render: (row: PaymentNoteEmpenhoBasicDto) => {
        const pf = row.financialPlanningBasicDto;
        if (!pf) return '—';
        const ano = extractAno(pf.data);
        return `PF nº ${pf.numero}${ano != null ? `/${ano}` : ''}`;
      },
    },
    {
      key: 'status',
      label: 'Status NP',
      render: (row: PaymentNoteEmpenhoBasicDto) => (
        <StatusBadge status={row.paymentNoteBasicDto?.status ?? '—'} />
      ),
    },
    {
      key: 'acoes',
      label: 'Ações',
      stickyRight: true,
      render: (row: PaymentNoteEmpenhoBasicDto) => (
        <div className="flex items-center gap-1">
          <ActionIcon
            label="Ver vínculo"
            onClick={() => handleVer(row)}
            svg={ViewIcon}
            title="Ver todos os dados"
          />
          <ActionIcon
            label="Editar vínculo"
            onClick={() => handleEditar(row)}
            svg={EditIcon}
          />
          <ActionIcon
            label="Excluir vínculo"
            onClick={() => handleExcluir(row)}
            svg={DeleteIcon}
            variant="danger"
          />
        </div>
      ),
      className: 'w-[150px] shrink-0',
    },
  ];

  return (
    <div className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}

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
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
        </div>
      )}

      {!loading && vinculos.length === 0 && !error && (
        <EmptyState
          title="Nenhum vínculo encontrado"
          hint="Não há vínculos cadastrados entre Notas de Pagamento e Empenhos."
          actionLabel="+ Novo vínculo"
          onAction={handleNovo}
        />
      )}

      {!loading && vinculos.length > 0 && (
        <>
          <DataTable
            columns={columns}
            data={vinculos}
            density="comfortable"
            onRowClick={handleVer}
          />
          <Pagination
            pageNumber={pageNumber}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={loadPage}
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
          onEditar={
            drawerMode === 'ver' && drawerRecord
              ? () => setDrawerMode('editar')
              : undefined
          }
        />
      )}

      <ConfirmDialog
        isOpen={excluindo !== null}
        onClose={() => setExcluindo(null)}
        onConfirm={() => void confirmarExclusao()}
        title="Excluir vínculo"
        message={`Deseja realmente excluir o vínculo NP ${excluindo?.paymentNoteBasicDto?.numeroNp ?? excluindo?.id ?? ''}? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={excluindoLoading}
      />
    </div>
  );
}
