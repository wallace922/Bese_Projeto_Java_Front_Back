import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '../components/Input';
import { parseSearchQuery, type SearchCandidate } from '../lib/search-parser';
import { useAuth } from '../../contexts/AuthContext';
import {
  findNpByNumeroEAno,
  findEmpenhoByNumeroEAno,
  findFinancialPlanningByNumber,
  findEmpresaByCnpj,
  getUserByCpf,
  getAllTaxRules,
} from '../../services/api';

const CACHE_TTL_MS = 30_000;

/**
 * Busca global (Ctrl/⌘+K ou /). Dispara só ao pressionar Enter.
 *
 * `showTrigger=false` remove o botão visual (🔍) — o modal continua abrindo
 * pelo atalho de teclado global, posicionado fixo no centro da tela.
 */
export function GlobalSearch({ showTrigger = true }: { showTrigger?: boolean }) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [resultados, setResultados] = useState<SearchCandidate[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  // Atalho global: Ctrl/⌘+K ou "/" (fora de campos de texto) abre a busca
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setFocused(true);
        return;
      }
      if (!typing && e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setFocused(true);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  // Foca o input ao abrir
  useEffect(() => {
    if (focused) inputRef.current?.focus();
  }, [focused]);

  const cache = useRef<Map<string, { results: SearchCandidate[]; timestamp: number }>>(
    new Map()
  );
  const requestId = useRef(0);

  const limparBusca = useCallback(() => {
    setQuery('');
    setResultados(null);
    setErro(null);
    setFocused(false);
  }, []);

  const executarBusca = useCallback(
    async (q: string, currentRequestId: number) => {
      const cacheKey = q.toLowerCase();
      const agora = Date.now();

      // Cache em memória 30s
      const entry = cache.current.get(cacheKey);
      if (entry && agora - entry.timestamp < CACHE_TTL_MS) {
        if (currentRequestId === requestId.current) {
          setResultados(entry.results);
        }
        return;
      }

      setCarregando(true);
      setErro(null);

      const candidatos = parseSearchQuery(q, user?.role ?? 'USER');
      const resultados: SearchCandidate[] = [];

      for (const cand of candidatos) {
        if (cand.type === 'sintaxe') {
          resultados.push(cand);
          continue;
        }

        try {
          let encontrado = false;

          if (cand.type === 'np' || cand.type === 'empenho' || cand.type === 'planejamento') {
            const numero = cand.numero;
            const ano = cand.ano;
            let data: any = null;
            if (cand.type === 'np') {
              data = await findNpByNumeroEAno(numero, ano);
            } else if (cand.type === 'empenho') {
              data = await findEmpenhoByNumeroEAno(numero, ano);
            } else {
              data = await findFinancialPlanningByNumber(numero, ano);
            }
            if (data && data.data) {
              encontrado = true;
            }
          } else if (cand.type === 'empresa') {
            const data = await findEmpresaByCnpj(cand.cnpj);
            if (data && data.data) {
              encontrado = true;
              resultados.push(cand);
            }
          } else if (cand.type === 'usuario') {
            const data = await getUserByCpf(cand.cpf);
            if (data && data.data) {
              encontrado = true;
              resultados.push(cand);
            }
          } else if (cand.type === 'taxrule') {
            const data = await getAllTaxRules();
            if (data && data.data) {
              const filtrado = (data.data as any[]).filter(
                (r: any) => r.codEfd === cand.codEfd
              );
              if (filtrado.length > 0) {
                encontrado = true;
                resultados.push(cand);
              }
            }
          } else if (cand.type === 'ambiguo') {
            await Promise.all([
              findNpByNumeroEAno(cand.numero, cand.ano),
              findEmpenhoByNumeroEAno(cand.numero, cand.ano),
              findFinancialPlanningByNumber(cand.numero, cand.ano),
            ]);
            resultados.push(cand);
            continue;
          }

          if (!encontrado) {
            resultados.push({
              ...cand,
              type: 'sintaxe',
              mensagem: 'Não encontrado.',
            } as SearchCandidate);
          }
        } catch (e: any) {
          if (e?.response?.status === 429) {
            setErro('Muitas tentativas. Aguarde um minuto e tente novamente.');
          } else {
            resultados.push({
              ...cand,
              type: 'sintaxe',
              mensagem: 'Não encontrado.',
            } as SearchCandidate);
          }
        }
      }

      // Ignorar respostas obsoletas
      if (currentRequestId === requestId.current) {
        cache.current.set(cacheKey, { results: resultados, timestamp: agora });
        setResultados(resultados);
        setCarregando(false);
      }
    },
    []
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      limparBusca();
      return;
    }
    requestId.current += 1;
    const myId = requestId.current;
    setCarregando(true);
    setErro(null);
    executarBusca(q, myId);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setFocused(false);
      limparBusca();
    }
  };

  const navegarPara = useCallback((cand: SearchCandidate) => {
    if (cand.type === 'sintaxe') {
      limparBusca();
      return;
    }

    const numero = (cand as Extract<SearchCandidate, { type: 'np' | 'empenho' | 'planejamento' | 'ambiguo' }>).numero;
    const ano = (cand as Extract<SearchCandidate, { type: 'np' | 'empenho' | 'planejamento' | 'ambiguo' }>).ano;
    const cnpj = (cand as Extract<SearchCandidate, { type: 'empresa' }>).cnpj;
    const cpf = (cand as Extract<SearchCandidate, { type: 'usuario' }>).cpf;
    const codEfd = (cand as Extract<SearchCandidate, { type: 'taxrule' }>).codEfd;

    switch (cand.type) {
      case 'np':
        navigate(`/v2/notas?abrir=${numero}-${ano}`, { replace: true });
        break;
      case 'empenho':
        navigate(`/v2/empenhos?abrir=${numero}-${ano}`, { replace: true });
        break;
      case 'planejamento':
        navigate(`/v2/planejamentos?abrir=${numero}-${ano}`, { replace: true });
        break;
      case 'empresa':
        navigate(`/v2/empresas?busca=${encodeURIComponent(cnpj ?? '')}`, { replace: true });
        break;
      case 'usuario':
        navigate(`/v2/usuarios?cpf=${encodeURIComponent(cpf ?? '')}`, { replace: true });
        break;
      case 'taxrule':
        navigate(`/v2/regras-imposto?efd=${codEfd}`, { replace: true });
        break;
      case 'ambiguo':
        navigate(`/v2/notas?abrir=${numero}-${ano}`, { replace: true });
        break;
    }
    setFocused(false);
  }, [navigate, limparBusca]);

  return (
    <div className={showTrigger ? 'relative' : undefined}>
      {showTrigger && (
        <button
          onClick={() => setFocused((prev) => !prev)}
          className="h-9 w-9 rounded-ui-md border border-ui-border bg-ui-surface flex items-center justify-center text-ui-text hover:bg-ui-surface-2 focus-visible:ring-2 focus-visible:ring-ui-ring"
          aria-label={focused ? 'Fechar busca global' : 'Abrir busca global (Ctrl+K)'}
        >
          🔍
        </button>
      )}

      {focused && (
        <div
          className={
            showTrigger
              ? 'absolute top-full left-0 mt-2 w-80 bg-ui-surface border border-ui-border rounded-ui-lg shadow-ui-md z-50'
              : 'fixed top-16 left-1/2 -translate-x-1/2 w-80 max-w-[calc(100vw-2rem)] bg-ui-surface border border-ui-border rounded-ui-lg shadow-ui-md z-50'
          }
        >
          <form onSubmit={handleSubmit} className="p-3">
            <Input
              ref={inputRef}
              label="Buscar (ex.: NP 123/2025, emp 45/2025, pf 10/2025, efd 17019)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full"
              placeholder="Ctrl+K para buscar de qualquer tela"
            />
            {carregando && <p className="mt-1 text-xs text-ui-muted">Buscando...</p>}
            {erro && <p className="mt-1 text-xs text-ui-danger">{erro}</p>}
            {resultados && resultados.length > 0 && (
              <div className="mt-2 max-h-48 overflow-y-auto">
                {resultados.map((cand, i) => {
                  const label =
                    cand.type === 'sintaxe'
                      ? cand.mensagem
                      : `${cand.type.toUpperCase()} ${
                          'numero' in cand
                            ? cand.numero
                            : 'cnpj' in cand
                              ? cand.cnpj
                              : 'cpf' in cand
                                ? cand.cpf
                                : 'codEfd' in cand
                                  ? cand.codEfd
                                  : ''
                        }`;
                  return (
                    <button
                      key={i}
                      onClick={() => navegarPara(cand)}
                      className="w-full text-left px-3 py-2 text-sm text-ui-text hover:bg-ui-surface-2 transition-colors border-b border-ui-border/50 last:border-0"
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
            {resultados !== null && resultados.length === 0 && !carregando && !erro && (
              <p className="mt-2 text-[11px] text-ui-muted">Nenhum resultado para esta busca.</p>
            )}
            {resultados === null && !carregando && !erro && (
              <p className="mt-2 text-[11px] text-ui-muted">Digite algo para buscar.</p>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

export default GlobalSearch;
