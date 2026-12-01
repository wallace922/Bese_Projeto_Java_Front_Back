import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DeleteImpactDialog } from './DeleteImpactDialog';
import type { DeleteImpact } from '../../services/api';

const impactoComDeps: DeleteImpact = {
  entidade: 'EMPENHO',
  id: 7,
  rotulo: 'Empenho 123/2025',
  dependencias: [
    {
      tipo: 'VINCULOS',
      descricao: 'Vínculos com Notas de Pagamento — serão removidos em cascata',
      quantidade: 2,
      exemplos: ['NP 100/2025', 'NP 101/2025'],
    },
  ],
};

describe('DeleteImpactDialog', () => {
  it('lista as dependências (quantidade + exemplos) antes de confirmar', () => {
    render(
      <DeleteImpactDialog
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        impacto={impactoComDeps}
        titulo="Excluir empeho 123/2025"
      />
    );
    expect(screen.getByText('Empenho 123/2025')).toBeInTheDocument();
    expect(screen.getByText(/Vínculos com Notas de Pagamento/)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText(/NP 100\/2025, NP 101\/2025/)).toBeInTheDocument();
  });

  it('permite confirmar com cascata quando há dependências (allowCascade=true)', () => {
    const onConfirm = vi.fn();
    render(
      <DeleteImpactDialog isOpen onClose={vi.fn()} onConfirm={onConfirm} impacto={impactoComDeps} allowCascade />
    );
    fireEvent.click(screen.getByRole('button', { name: /excluir mesmo assim/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('bloqueia a confirmação quando allowCascade=false e há dependências (Empresa conservadora)', () => {
    render(
      <DeleteImpactDialog isOpen onClose={vi.fn()} onConfirm={vi.fn()} impacto={impactoComDeps} allowCascade={false} />
    );
    expect(screen.getByRole('button', { name: /excluir mesmo assim/i })).toBeDisabled();
    expect(screen.getByText(/não pode ser excluído/i)).toBeInTheDocument();
  });

  it('mostra "exclusão segura" e habilita confirmar quando não há dependências', () => {
    const onConfirm = vi.fn();
    const impactoVazio: DeleteImpact = { entidade: 'EMPRESA', id: 1, rotulo: 'Empresa X', dependencias: [] };
    render(
      <DeleteImpactDialog isOpen onClose={vi.fn()} onConfirm={onConfirm} impacto={impactoVazio} allowCascade={false} />
    );
    expect(screen.getByText(/Nenhuma dependência encontrada/)).toBeInTheDocument();
    const btn = screen.getByRole('button', { name: /excluir mesmo assim/i });
    expect(btn).toBeEnabled();
    fireEvent.click(btn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('mostra erro do back (ex.: 400 regra de negócio) sem fechar', () => {
    render(
      <DeleteImpactDialog
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        impacto={impactoComDeps}
        allowCascade
        erro="Empresa não pode ser excluída: possui Nota(s) de Pagamento associada(s)."
      />
    );
    expect(screen.getByText(/possui Nota\(s\) de Pagamento/)).toBeInTheDocument();
  });
});
