import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as api from '../../../services/api';
import type { PaymentNoteDto } from '../../../types';
import Notas from './Notas';

vi.mock('../../../services/api', () => ({
  getAllNp: vi.fn(),
  findNpByNumeroEAno: vi.fn(),
  findEmpresaByCnpj: vi.fn(),
  getOpcoesReceitaPorEfd: vi.fn(),
  saveEmpresa: vi.fn(),
  saveEmpenho: vi.fn(),
  previewPaymentNote: vi.fn(),
  savePaymentNote: vi.fn(),
  updatePaymentNote: vi.fn(),
  findEmpenhoByNumeroEAno: vi.fn(),
  findFinancialPlanningByNumber: vi.fn(),
  savePaymentEmpenho: vi.fn(),
  updatePaymentEmpenho: vi.fn(),
  countNpByStatus: vi.fn(),
  NP_STATUS_CHANGED_EVENT: 'ui-v2:np-status-changed',
  getImpactoNp: vi.fn(),
  deleteNp: vi.fn(),
}));

vi.mock('../../../contexts/ToastContext', () => ({
  useToast: () => ({
    toasts: [],
    push: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    dismiss: vi.fn(),
  }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const nota: PaymentNoteDto = {
  id: 1,
  numeroNp: 100,
  dataLiquidacao: '15/01/2025',
  empresa: { nome: 'Empresa Teste', cnpj: '11222333000145' },
  docOrigin: 'DOC',
  value: 1500,
  status: 'PAGA',
  datePayment: '20/01/2025',
  items: [
    {
      id: 1,
      description: 'Serviço consultoria',
      value: 1500,
      taxes: [
        {
          tipo: 'NAO_OPTANTE',
          codEfd: 1708,
          codigoReceita: 1234,
          taxStatus: 'CALCULATED',
          calculatedItems: [{ taxType: 'IR', rate: 0.012, amount: 18 }],
        },
      ],
    },
  ],
};

function renderPage(entry = '/notas') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <div className="ui-v2">
        <Notas />
      </div>
    </MemoryRouter>
  );
}

describe('Notas (lista e visualização)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getOpcoesReceitaPorEfd).mockResolvedValue({
      data: [],
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.findEmpresaByCnpj).mockResolvedValue({
      data: nota.empresa,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.getAllNp).mockResolvedValue({
      data: {
        content: [nota],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('lista notas com valor, status, data de pagamento e nº de itens', async () => {
    await act(async () => {
      renderPage();
    });

    expect(await screen.findByText('Empresa Teste')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.getByText('R$ 1.500,00')).toBeInTheDocument();
    expect(screen.getByText('Paga')).toBeInTheDocument();
    expect(screen.getByText('pago em 20/01/2025')).toBeInTheDocument();
    expect(screen.getByText('1 item(s)')).toBeInTheDocument();
  });

  it('abre o drawer de visualização pela busca exata Nº + Ano', async () => {
    vi.mocked(api.findNpByNumeroEAno).mockResolvedValue({
      data: nota,
      status: 200,
      errorMessage: null,
    });
    await act(async () => {
      renderPage();
    });
    await screen.findByText('Empresa Teste');

    fireEvent.change(screen.getByLabelText('Nº NP'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('Ano'), { target: { value: '2025' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^buscar$/i }));
    });

    expect(api.findNpByNumeroEAno).toHaveBeenCalledWith(100, 2025);
    expect(await screen.findByRole('dialog')).toHaveTextContent('Nota de Pagamento nº 100');
    expect(screen.getByText('Serviço consultoria')).toBeInTheDocument();
    expect(screen.getByText('Cód. EFD')).toBeInTheDocument();
    expect(screen.getByText('IR')).toBeInTheDocument();
  });

  it('abre o formulário de nova nota a partir da lista', async () => {
    await act(async () => {
      renderPage();
    });
    await screen.findByText('Empresa Teste');

    fireEvent.click(screen.getByRole('button', { name: /nova nota/i }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Nova Nota de Pagamento');
  });

  it('abre o formulário de edição a partir do drawer de visualização', async () => {
    await act(async () => {
      renderPage();
    });
    await screen.findByText('Empresa Teste');

    fireEvent.click(screen.getByText('100'));
    // Nome exato do botão "Editar nota" do drawer de visualização (a tabela tem "Editar nota 100")
    fireEvent.click(await screen.findByRole('button', { name: 'Editar nota' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Editar Nota de Pagamento');
    expect(screen.getByDisplayValue('DOC')).toBeInTheDocument();
  });

  it('após criar a NP, o MESMO drawer fica aberto com a seção de vínculo (botão próprio) — sem fluxo separado', async () => {
    vi.mocked(api.savePaymentNote).mockResolvedValue({
      data: { ...nota, status: 'A_PAGAR', datePayment: null },
      status: 201,
      errorMessage: null,
    });

    await act(async () => {
      renderPage();
    });
    await screen.findByText('Empresa Teste');

    fireEvent.click(screen.getByRole('button', { name: /nova nota/i }));
    await screen.findByRole('dialog');

    fireEvent.change(document.getElementById('nota-numero')!, { target: { value: '100' } });
    fireEvent.change(document.getElementById('nota-data-liquidacao')!, { target: { value: '2025-01-15' } });
    fireEvent.change(document.getElementById('nota-doc-origem')!, { target: { value: 'DOC' } });

    const cnpj = screen.getByLabelText(/cnpj da empresa/i);
    await act(async () => {
      fireEvent.change(cnpj, { target: { value: '11222333000145' } });
      fireEvent.blur(cnpj);
    });
    await act(async () => {
      fireEvent.change(document.getElementById('item-valor-0')!, { target: { value: '1500,00' } });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /cadastrar nota de pagamento/i }));
    });
    expect(await screen.findByText(/backend recalculará os impostos/i)).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /sim, salvar/i }));
    });

    await waitFor(() => expect(api.savePaymentNote).toHaveBeenCalledTimes(1));
    // NP salva sem vínculo; aviso na própria tela
    expect(await screen.findByText(/cadastrada com sucesso \(sem vínculo\)/i)).toBeInTheDocument();
    // Não existe mais botão "Vincular esta NP agora" nem segundo drawer
    expect(screen.queryByRole('button', { name: /vincular esta np agora/i })).toBeNull();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    // A seção de vínculo está na MESMA tela, toda manual (NP nº/ano + Empenho + valor, sem PF)
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Vínculo (opcional — passo à parte)');
    expect(screen.getByRole('button', { name: /salvar vínculo/i })).toBeEnabled();
    expect(document.getElementById('vinculo-np-numero')).not.toBeNull();
    expect(document.getElementById('vinculo-np-ano')).not.toBeNull();
    expect(document.getElementById('vinculo-empenho-numero')!).toBeEnabled();
    expect(document.getElementById('vinculo-pf-numero')).toBeNull();
    expect(document.getElementById('vinculo-pf-ano')).toBeNull();
    // Vínculo é opcional: nada foi enviado para /API/PaymentEmpenho
    expect(api.savePaymentEmpenho).not.toHaveBeenCalled();
  });

  it('abre o drawer via deep link ?abrir=nº-ano', async () => {
    vi.mocked(api.findNpByNumeroEAno).mockResolvedValue({
      data: nota,
      status: 200,
      errorMessage: null,
    });

    await act(async () => {
      renderPage('/notas?abrir=100-2025');
    });

    await waitFor(() => {
      expect(api.findNpByNumeroEAno).toHaveBeenCalledWith(100, 2025);
      expect(screen.getByRole('dialog')).toHaveTextContent('Nota de Pagamento nº 100');
    });
  });

  it('exclui a nota em cascata após confirmar o diálogo de impacto (e dispara evento do badge)', async () => {
    vi.mocked(api.getImpactoNp).mockResolvedValue({
      data: {
        entidade: 'NOTA_PAGAMENTO',
        id: 1,
        rotulo: 'NP 100/2025',
        dependencias: [
          {
            tipo: 'VINCULOS',
            descricao: 'Vínculos com Empenhos/Planejamentos — serão removidos em cascata',
            quantidade: 1,
            exemplos: ['Vínculo 9 → Empenho 10/2025'],
          },
          { tipo: 'ITENS', descricao: 'Itens da nota — removidos em cascata com a nota', quantidade: 1, exemplos: [] },
        ],
      },
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.deleteNp).mockResolvedValue({ data: undefined, status: 204, errorMessage: null });
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    await act(async () => {
      renderPage();
    });
    await screen.findByText('Empresa Teste');

    // Clica em excluir → dry-run de impacto abre o diálogo com as dependências
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Excluir nota 100' }));
    });
    expect(api.getImpactoNp).toHaveBeenCalledWith(1);
    expect(await screen.findByText(/Vínculos com Empenhos\/Planejamentos/)).toBeInTheDocument();
    expect(screen.getByText(/Vínculo 9 → Empenho 10\/2025/)).toBeInTheDocument();
    expect(screen.getByText(/Itens da nota/)).toBeInTheDocument();

    // Confirma → DELETE ?cascade=true + evento que atualiza o badge A_PAGAR
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /excluir mesmo assim/i }));
    });
    expect(api.deleteNp).toHaveBeenCalledWith(1, true);
    await waitFor(() =>
      expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({ type: 'ui-v2:np-status-changed' }))
    );
  });

  it('mostra o erro 400 no diálogo e não chama DELETE quando o impacto falha', async () => {
    vi.mocked(api.getImpactoNp).mockResolvedValue({
      data: null,
      status: 500,
      errorMessage: 'Erro ao verificar dependências.',
    });

    await act(async () => {
      renderPage();
    });
    await screen.findByText('Empresa Teste');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Excluir nota 100' }));
    });
    expect(api.getImpactoNp).toHaveBeenCalledWith(1);
    expect(await screen.findByText('Erro ao verificar dependências.')).toBeInTheDocument();
    // Sem impacto carregado, o botão de confirmar fica desabilitado
    expect(screen.getByRole('button', { name: /excluir mesmo assim/i })).toBeDisabled();
    expect(api.deleteNp).not.toHaveBeenCalled();
  });
});
