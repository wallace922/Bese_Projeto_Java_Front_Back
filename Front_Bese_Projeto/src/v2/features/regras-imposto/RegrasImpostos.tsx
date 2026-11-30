import { useState, useCallback, useEffect } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { DataTable } from '../../components/DataTable';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Alert } from '../../components/Alert';
import { Badge } from '../../components/Badge';
import { useDrawerRoute } from '../../hooks/useDrawerRoute';
import RegraImpostoDrawer from './RegraImpostoDrawer';
import type { TaxRuleDto } from '../../../types';
import { getAllTaxRules } from '../../../services/api';

/** Badge de status com cor semântica. */
function StatusBadge({ status }: { status: string }) {
  const isAtivo = !status;
  return (
    <Badge variant={isAtivo ? 'success' : 'default'}>
      {isAtivo ? 'Em vigor' : 'Encerrada'}
    </Badge>
  );
}

/** Tela de Regras de Imposto — padrão lista+drawer (§8.7). */
export default function RegrasImpostos() {
  const [data, setData] = useState<TaxRuleDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await getAllTaxRules();
    if (result.data) {
      setData(result.data);
    } else {
      setError(result.errorMessage ?? 'Erro ao carregar lista.');
    }
    setLoading(false);
  }, []);

  // Carrega as regras ao montar a tela
  useEffect(() => {
    loadData();
  }, [loadData]);

  const { mode, record, isOpen, openNovo, openEditar, fechar } =
    useDrawerRoute<TaxRuleDto>();

  const handleNovo = () => openNovo();
  const handleEditar = (item: TaxRuleDto) => openEditar(item);

  const columns = [
    {
      key: 'codEfd',
      label: 'Cód. EFD',
      numeric: true,
      className: 'w-[90px] shrink-0 font-mono text-[14px] text-right',
      render: (row: TaxRuleDto) => row.codEfd.toString(),
    },
    {
      key: 'codigoReceita',
      label: 'Cód. Receita',
      numeric: true,
      className: 'w-[90px] shrink-0 font-mono text-[14px] text-right',
      render: (row: TaxRuleDto) => row.codigoReceita?.toString() ?? '—',
    },
    {
      key: 'descricao',
      label: 'Descrição',
      render: (row: TaxRuleDto) => row.description,
    },
    {
      key: 'dataInicioVigencia',
      label: 'Início Vigência',
      className: 'w-[120px] shrink-0',
      render: (row: TaxRuleDto) => row.dataInicioVigencia,
    },
    {
      key: 'dataFimVigencia',
      label: 'Fim Vigência',
      className: 'w-[120px] shrink-0',
      render: (row: TaxRuleDto) => row.dataFimVigencia ?? '—',
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: TaxRuleDto) => <StatusBadge status={row.dataFimVigencia ?? ''} />,
    },
  ];

  return (
    <div className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}

      <PageHeader
        title="Regras de Imposto"
        description="Cadastro e busca de regras de tributação"
        actions={
          <Button variant="primary" onClick={handleNovo} disabled={loading}>
            + Nova Regra
          </Button>
        }
      />

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ui-primary" />
        </div>
      )}

      {!loading && data.length === 0 && !error && (
        <EmptyState
          title="Nenhuma regra de imposto encontrada"
          hint="Não há regras de imposto cadastradas. Use o botão acima para criar uma nova regra."
          actionLabel="+ Nova Regra"
          onAction={handleNovo}
        />
      )}

      {!loading && data.length > 0 && (
        <>
          <DataTable
            columns={columns}
            data={data}
            density="comfortable"
            onRowClick={handleEditar}
          />
        </>
      )}

      {isOpen && record && (
        <RegraImpostoDrawer
          isOpen={isOpen}
          mode={mode as 'novo' | 'editar'}
          record={record}
          onClose={fechar}
          onSuccess={loadData}
        />
      )}
    </div>
  );
}
