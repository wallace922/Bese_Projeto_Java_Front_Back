import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as api from '../../../services/api';
import type { PaymentNoteDto } from '../../../types';
import NotaForm, { type NotaFormProps } from './NotaForm';

vi.mock('../../../services/api', () => ({
  findEmpresaByCnpj: vi.fn(),
  getOpcoesReceitaPorEfd: vi.fn(),
  saveEmpresa: vi.fn(),
  saveEmpenho: vi.fn(),
  previewPaymentNote: vi.fn(),
  savePaymentNote: vi.fn(),
  updatePaymentNote: vi.fn(),
  findEmpenhoByNumeroEAno: vi.fn(),
  findNpByNumeroEAno: vi.fn(),
  savePaymentEmpenho: vi.fn(),
}));

vi.mock('../../../contexts/ToastContext', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }),
}));

const nota: PaymentNoteDto = {
  id: 7,
  numeroNp: 100,
  dataLiquidacao: '15/01/2025',
  empresa: { nome: 'Empresa Teste', cnpj: '11222333000145' },
  docOrigin: 'DOC-001',
  status: 'A_PAGAR',
  items: [{ description: 'Serviço', value: 1500, taxes: [{ tipo: 'OPTANTE', codEfd: null }] }],
  datePayment: null,
};

function renderForm(overrides: Partial<NotaFormProps> = {}) {
  const props: NotaFormProps = {
    isOpen: true,
    mode: 'novo',
    record: null,
    onClose: vi.fn(),
    onSuccess: vi.fn(),
    ...overrides,
  };
  return { props, ...render(<div className="ui-v2"><NotaForm {...props} /></div>) };
}

async function preencherCamposObrigatorios() {
  fireEvent.change(screen.getByLabelText(/^nº np/i), { target: { value: '100' } });
  fireEvent.change(screen.getByLabelText(/data de liquidação/i), { target: { value: '2025-01-15' } });
  fireEvent.change(screen.getByLabelText(/doc\. origem/i), { target: { value: 'DOC-001' } });

  const cnpjInput = screen.getByLabelText(/cnpj da empresa/i);
  await act(async () => {
    fireEvent.change(cnpjInput, { target: { value: '11222333000145' } });
    fireEvent.blur(cnpjInput);
  });
  expect(api.findEmpresaByCnpj).toHaveBeenCalledWith('11222333000145');
  expect(screen.getAllByText(/empresa teste/i).length).toBeGreaterThan(0);

  // Cada alteração precisa de um flush: o editor é controlado e usa o item
  // da renderização atual para montar o próximo estado.
  await act(async () => {
    fireEvent.change(screen.getByLabelText(/tipo de tributação/i), { target: { value: 'NAO_OPTANTE' } });
  });
  await act(async () => {
    fireEvent.change(screen.getByLabelText(/cód\. efd/i), { target: { value: '1708' } });
  });
  await act(async () => {
    fireEvent.change(document.getElementById('item-valor-0')!, { target: { value: '1500,00' } });
  });
}

describe('NotaForm (novo/editar)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getOpcoesReceitaPorEfd).mockResolvedValue({
      data: [{
        id: 1,
        codEfd: 1708,
        codigoReceita: 1234,
        description: 'IRPJ',
        dataInicioVigencia: '2025-01-01',
        dataFimVigencia: null,
        items: [],
      }],
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.findEmpresaByCnpj).mockResolvedValue({
      data: { nome: 'Empresa Teste', cnpj: '11222333000145' },
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.previewPaymentNote).mockResolvedValue({
      data: {
        ...nota,
        id: undefined,
        items: [{
          value: 1500,
          taxes: [{ tipo: 'NAO_OPTANTE', codEfd: 1708, calculatedItems: [{ taxType: 'IR', rate: 0.012, amount: 18 }] }],
        }],
      },
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.savePaymentNote).mockResolvedValue({ data: nota, status: 201, errorMessage: null });
    vi.mocked(api.updatePaymentNote).mockResolvedValue({ data: nota, status: 200, errorMessage: null });
    vi.mocked(api.findEmpenhoByNumeroEAno).mockResolvedValue({
      data: { id: 1, numero: 45, ano: 2026 } as any,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.findNpByNumeroEAno).mockResolvedValue({
      data: nota,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.savePaymentEmpenho).mockResolvedValue({
      data: { id: 9 } as any,
      status: 201,
      errorMessage: null,
    });
  });

  it('bloqueia salvamento sem campos obrigatórios', async () => {
    renderForm();
    fireEvent.click(screen.getByRole('button', { name: /cadastrar nota de pagamento/i }));

    expect(await screen.findByText(/preencha todos os campos obrigatórios/i)).toBeInTheDocument();
    expect(api.savePaymentNote).not.toHaveBeenCalled();
  });

  it('rejeita data de liquidação futura', async () => {
    renderForm();
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    const valor = `${amanha.getFullYear()}-${String(amanha.getMonth() + 1).padStart(2, '0')}-${String(amanha.getDate()).padStart(2, '0')}`;

    fireEvent.change(screen.getByLabelText(/^nº np/i), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText(/data de liquidação/i), { target: { value: valor } });
    fireEvent.change(screen.getByLabelText(/doc\. origem/i), { target: { value: 'DOC-001' } });
    fireEvent.click(screen.getByRole('button', { name: /cadastrar nota de pagamento/i }));

    expect(await screen.findByText(/não pode ser no futuro/i)).toBeInTheDocument();
  });

  it('calcula prévia, confirma o aviso de recálculo e cadastra a nota', async () => {
    const { props } = renderForm();
    await preencherCamposObrigatorios();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /calcular prévia/i }));
    });
    await waitFor(() => expect(api.previewPaymentNote).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('IR')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /cadastrar nota de pagamento/i }));
    expect(await screen.findByText(/backend recalculará os impostos/i)).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /sim, salvar/i }));
    });
    await waitFor(() => expect(api.savePaymentNote).toHaveBeenCalledTimes(1));
    expect(api.savePaymentNote).toHaveBeenCalledWith(expect.objectContaining({
      numeroNp: 100,
      dataLiquidacao: '2025-01-15',
      docOrigin: 'DOC-001',
      empresa: { nome: 'Empresa Teste', cnpj: '11222333000145' },
    }));
    expect(props.onSuccess).toHaveBeenCalledWith(nota, 'novo');
  });

  it('cadastra empresa rápida e preenche o CNPJ da nota', async () => {
    vi.mocked(api.saveEmpresa).mockResolvedValue({
      data: { nome: 'Empresa Nova', cnpj: '11222333000145' },
      status: 201,
      errorMessage: null,
    });
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: /cadastrar empresa/i }));
    const quickCnpj = document.getElementById('quick-empresa-cnpj')!;
    await act(async () => {
      fireEvent.change(quickCnpj, { target: { value: '1122233300014' } });
    });
    expect(quickCnpj).toHaveValue('11.222.333/0001-4');

    await act(async () => {
      fireEvent.change(quickCnpj, { target: { value: '11222333000145' } });
      fireEvent.change(document.getElementById('quick-empresa-nome')!, {
        target: { value: 'Empresa Nova' },
      });
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cadastrar empresa' }));
    });

    await waitFor(() => {
      expect(api.saveEmpresa).toHaveBeenCalledWith({
        nome: 'Empresa Nova',
        cnpj: '11222333000145',
      });
    });
    expect(screen.getByLabelText(/cnpj da empresa/i)).toHaveValue('11.222.333/0001-45');
    expect(screen.getAllByText(/empresa nova/i).length).toBeGreaterThan(0);
  });

  it('salva o vínculo com o botão próprio, NP nº/ano digitados manualmente e SEM campos de PF', async () => {
    const { props } = renderForm();

    // A seção de vínculo é toda manual: habilitada desde o início, sem campos de PF
    expect(screen.getByRole('button', { name: /salvar vínculo/i })).toBeEnabled();
    expect(document.getElementById('vinculo-np-numero')).not.toBeNull();
    expect(document.getElementById('vinculo-np-ano')).not.toBeNull();
    expect(document.getElementById('vinculo-pf-numero')).toBeNull();
    expect(document.getElementById('vinculo-pf-ano')).toBeNull();

    await preencherCamposObrigatorios();

    fireEvent.click(screen.getByRole('button', { name: /cadastrar nota de pagamento/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /sim, salvar/i }));
    });
    await waitFor(() => expect(api.savePaymentNote).toHaveBeenCalledTimes(1));
    // A NP foi salva SOZINHA: onSuccess vai sem dados de vínculo (2 argumentos)
    expect(props.onSuccess).toHaveBeenCalledWith(nota, 'novo');
    expect(vi.mocked(props.onSuccess).mock.calls[0]).toHaveLength(2);
    // Nenhum vínculo foi criado junto
    expect(api.savePaymentEmpenho).not.toHaveBeenCalled();

    expect(await screen.findByText(/cadastrada com sucesso \(sem vínculo\)/i)).toBeInTheDocument();

    // Usuário preenche o vínculo manualmente: NP nº/ano + Empenho nº/ano + valor
    fireEvent.change(document.getElementById('vinculo-np-numero')!, { target: { value: '100' } });
    fireEvent.change(document.getElementById('vinculo-np-ano')!, { target: { value: '2025' } });
    fireEvent.change(document.getElementById('vinculo-empenho-numero')!, { target: { value: '45' } });
    fireEvent.change(document.getElementById('vinculo-empenho-ano')!, { target: { value: '2026' } });
    fireEvent.change(document.getElementById('vinculo-valor')!, { target: { value: '1500' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /salvar vínculo/i }));
    });
    await waitFor(() => expect(api.savePaymentEmpenho).toHaveBeenCalledTimes(1));
    // NP e Empenho resolvidos pelos lookups manuais
    expect(api.findNpByNumeroEAno).toHaveBeenCalledWith(100, 2025);
    expect(api.findEmpenhoByNumeroEAno).toHaveBeenCalledWith(45, 2026);

    // Payload no formato do PaymentNoteEmpenhoBasicDto do back-end, SEM planejamento
    const payload = vi.mocked(api.savePaymentEmpenho).mock.calls[0][0] as any;
    expect(payload).toHaveProperty('paymentNoteBasicDto.numeroNp', 100);
    expect(payload).toHaveProperty('empenhoDto.numero', 45);
    expect(payload).toHaveProperty('empenhoDto.ano', 2026);
    expect(payload).toHaveProperty('financialPlanningBasicDto', null);
    expect(payload).toHaveProperty('value', 1500);
    expect(payload).not.toHaveProperty('paymentNote');
    expect(payload).not.toHaveProperty('empenho');

    expect(await screen.findByText(/vínculo criado/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /vínculo salvo/i })).toBeDisabled();
  });

  it('mostra o erro e não confirma sucesso quando o back-end recusa o vínculo', async () => {
    vi.mocked(api.savePaymentEmpenho).mockResolvedValue({
      data: null,
      status: 400,
      errorMessage: 'Vínculo duplicado para esta NP/Empenho.',
    } as any);
    renderForm();
    await preencherCamposObrigatorios();

    fireEvent.click(screen.getByRole('button', { name: /cadastrar nota de pagamento/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /sim, salvar/i }));
    });
    await waitFor(() => expect(api.savePaymentNote).toHaveBeenCalledTimes(1));

    fireEvent.change(document.getElementById('vinculo-np-numero')!, { target: { value: '100' } });
    fireEvent.change(document.getElementById('vinculo-np-ano')!, { target: { value: '2025' } });
    fireEvent.change(document.getElementById('vinculo-empenho-numero')!, { target: { value: '45' } });
    fireEvent.change(document.getElementById('vinculo-empenho-ano')!, { target: { value: '2026' } });
    fireEvent.change(document.getElementById('vinculo-valor')!, { target: { value: '1500' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /salvar vínculo/i }));
    });

    // Erro do back-end aparece; NÃO mostra mensagem de sucesso nem desabilita o botão
    expect(await screen.findByText(/vínculo duplicado/i)).toBeInTheDocument();
    expect(screen.queryByText(/vínculo criado/i)).toBeNull();
    expect(screen.getByRole('button', { name: /salvar vínculo/i })).toBeEnabled();
  });

  it('exige NP, empeho e valor (nessa ordem) antes de chamar o back-end', async () => {
    renderForm();
    await preencherCamposObrigatorios();
    fireEvent.click(screen.getByRole('button', { name: /cadastrar nota de pagamento/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /sim, salvar/i }));
    });
    await waitFor(() => expect(api.savePaymentNote).toHaveBeenCalledTimes(1));

    // Sem nada preenchido → exige NP
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /salvar vínculo/i }));
    });
    expect(await screen.findByText(/informe o nº e o ano da np/i)).toBeInTheDocument();
    expect(api.savePaymentEmpenho).not.toHaveBeenCalled();

    // Com NP preenchida → exige Empenho
    fireEvent.change(document.getElementById('vinculo-np-numero')!, { target: { value: '100' } });
    fireEvent.change(document.getElementById('vinculo-np-ano')!, { target: { value: '2025' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /salvar vínculo/i }));
    });
    expect(await screen.findByText(/informe o nº e o ano do empenho/i)).toBeInTheDocument();
    expect(api.savePaymentEmpenho).not.toHaveBeenCalled();

    // Com NP + Empenho → exige valor
    fireEvent.change(document.getElementById('vinculo-empenho-numero')!, { target: { value: '45' } });
    fireEvent.change(document.getElementById('vinculo-empenho-ano')!, { target: { value: '2026' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /salvar vínculo/i }));
    });
    expect(await screen.findByText(/informe o valor do vínculo/i)).toBeInTheDocument();
    expect(api.savePaymentEmpenho).not.toHaveBeenCalled();
  });

  it('seção de vínculo rápido fica por último no form (depois de Itens), só no modo novo', () => {
    renderForm({ mode: 'novo' });
    const itens = screen.getByText('Itens e Tributação');
    const vinculo = screen.getByText(/passo à parte/i);
    // Vínculo aparece DEPOIS de "Itens e Tributação" no documento (não no meio do form)
    expect(itens.compareDocumentPosition(vinculo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Empresa também fica antes do vínculo
    const empresa = screen.getByText('Empresa');
    expect(empresa.compareDocumentPosition(vinculo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('não exibe a seção de vínculo no modo editar', () => {
    renderForm({ mode: 'editar', record: nota });
    expect(screen.queryByText(/vínculo \(opcional —/i)).toBeNull();
  });

  it('cadastra a NP sem vínculo quando os campos de vínculo ficam vazios', async () => {
    const { props } = renderForm();
    await preencherCamposObrigatorios();

    fireEvent.click(screen.getByRole('button', { name: /cadastrar nota de pagamento/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /sim, salvar/i }));
    });
    await waitFor(() => expect(api.savePaymentNote).toHaveBeenCalledTimes(1));
    // Sem dados de vínculo preenchidos, onSuccess vai SEM o 3º argumento (vínculo)
    expect(props.onSuccess).toHaveBeenCalledWith(nota, 'novo');
    expect(vi.mocked(props.onSuccess).mock.calls[0]).toHaveLength(2);
  });

  it('preserva o id no modo editar', async () => {
    const { props } = renderForm({ mode: 'editar', record: nota });
    fireEvent.change(screen.getByLabelText(/doc\. origem/i), { target: { value: 'DOC-002' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar alterações/i }));
    expect(await screen.findByText(/deseja mesmo atualizar/i)).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /sim, salvar/i }));
    });
    await waitFor(() => expect(api.updatePaymentNote).toHaveBeenCalledTimes(1));
    expect(api.updatePaymentNote).toHaveBeenCalledWith(expect.objectContaining({
      id: 7,
      docOrigin: 'DOC-002',
      dataLiquidacao: '2025-01-15',
    }));
    expect(props.onSuccess).toHaveBeenCalledWith(nota, 'editar');
  });
});
