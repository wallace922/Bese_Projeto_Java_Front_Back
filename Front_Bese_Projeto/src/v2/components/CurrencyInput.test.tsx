import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CurrencyInput from './CurrencyInput';

describe('CurrencyInput', () => {
  it('converte "1.500,30" → número 1500.30', () => {
    const onValueChange = vi.fn();
    render(
      <CurrencyInput id="currency" label="Valor" onValueChange={onValueChange} />
    );
    const input = screen.getByLabelText(/valor/i);
    fireEvent.change(input, { target: { value: '1.500,30' } });
    expect(onValueChange).toHaveBeenCalledWith(
      expect.objectContaining({ number: 1500.30, raw: '1.500,30' })
    );
  });

  it('converte "1500" → número 1500', () => {
    const onValueChange = vi.fn();
    render(<CurrencyInput id="currency" onValueChange={onValueChange} />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: '1500' } });
    expect(onValueChange).toHaveBeenCalledWith(
      expect.objectContaining({ number: 1500, raw: '1500' })
    );
  });

  it('D-11: "1.500" (sem vírgula) exibe aviso não bloqueante', () => {
    render(<CurrencyInput id="currency" />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: '1.500' } });
    expect(screen.getByText(/valor com ponto sem vírgula/i)).not.toBeNull();
  });

  it('D-11: "1.500,30" (com vírgula) não exibe aviso', () => {
    render(<CurrencyInput id="currency" />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: '1.500,30' } });
    expect(screen.queryByText(/valor com ponto sem vírgula/i)).toBeNull();
  });

  it('D-11: "1500.30" (formato EN) não exibe aviso', () => {
    render(<CurrencyInput id="currency" />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: '1500.30' } });
    expect(screen.queryByText(/valor com ponto sem vírgula/i)).toBeNull();
  });

  it('valor inválido → número null', () => {
    const onValueChange = vi.fn();
    render(<CurrencyInput id="currency" onValueChange={onValueChange} />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'abc' } });
    expect(onValueChange).toHaveBeenCalledWith(
      expect.objectContaining({ number: null, raw: 'abc' })
    );
  });

  it('valor inválido "abc" → número null', () => {
    const onValueChange = vi.fn();
    render(<CurrencyInput id="currency" onValueChange={onValueChange} />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'abc' } });
    expect(onValueChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ number: null, raw: 'abc' })
    );
  });
});
