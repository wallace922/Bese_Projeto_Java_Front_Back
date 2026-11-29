# Testes — Sistema Tesouraria BESE (Frontend)

## Stack de testes

| Camada | Ferramenta | Versão |
|--------|-----------|--------|
| Runner | Vitest | 5.1.2 |
| Ambiente | jsdom | 31 |
| Renderização | @testing-library/react | 16 |
| Eventos de usuário | @testing-library/user-event | 14 |
| Matchers DOM | @testing-library/jest-dom | 8 |

## Scripts

| Script | Comando | Uso |
|--------|---------|-----|
| `npm test` | `vitest run` | Executa todos os testes uma vez (CI) |
| `npm run test:watch` | `vitest` | Modo watch (desenvolvimento) |

## Estrutura

- `src/test/setup.ts` — arquivo de setup (importa `@testing-library/jest-dom`)
- `vitest.config` dentro de `vite.config.ts` — `environment: jsdom`, `globals: true`, `setupFiles: ['./src/test/setup.ts']`, `css: false`
- Testes unitários e de componente ficam ao lado do código-fonte, com sufixo `.test.ts` ou `.test.tsx`

## Como mockar `services/api.ts`

O contrato com o backend fica em `src/services/api.ts` (arquivo **congelado** — não alterar). Nos testes, use `vi.mock` para substituí-lo por uma implementação falsa:

```ts
import { vi } from 'vitest';
import { api, getAllEmpresa, saveEmpresa } from '@/services/api';

// Mocka todo o módulo api.ts
vi.mock('@/services/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  getAllEmpresa: vi.fn(),
  saveEmpresa: vi.fn(),
  // ... demais funções que precisar mockar
}));
```

Exemplo de uso em um teste de componente:

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { getAllEmpresa } from '@/services/api';
import { EmpresasPage } from './EmpresasPage';

vi.mocked(getAllEmpresa).mockResolvedValue({
  data: { content: [], pageNumber: 0, pageSize: 50, totalElements: 0, totalPages: 0, isLast: true },
  status: 200,
  errorMessage: null,
});

render(<EmpresasPage />);
expect(screen.getByText(/nenhuma empresa encontrada/i)).toBeInTheDocument();
```

### Regras importantes

1. **Nunca chame a API real nos testes.** Toda chamada de rede deve ser mockada com `vi.mock('@/services/api', ...)`.
2. **Use `vi.mocked(fn).mockResolvedValue(...)`** ou `mockRejectedValue` para simular sucesso/falha.
3. **Limpe mocks entre testes** com `vi.clearAllMocks()` ou `vi.resetAllMocks()` em `beforeEach`/`afterEach`, conforme necessário.
4. O axios instância `api` usa `withCredentials: true` e `baseURL` vinda de `VITE_API_URL`. No jsdom isso não faz requisições reais se você mockar as funções exportadas.

## Adicionando um novo teste

1. Crie o arquivo `*.test.ts` ou `*.test.tsx` ao lado do código testado (ex.: `src/lib/utils.test.ts`).
2. Importe as funções a serem testadas.
3. Se o componente usar `services/api`, faça `vi.mock('@/services/api', ...)` antes de importar o componente.
4. Rode `npm test` para executar todos os testes.

## O que não deve ser testado aqui

- E2E (Playwright) — bloqueado até existir ambiente de homologação com dados anonimizados (tarefa T1.4).
- Backend, banco, migrations — fora do escopo do frontend.
