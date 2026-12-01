import { Alert } from './Alert';
import { Badge } from './Badge';
import { Button } from './Button';
import { Modal } from './Modal';
import type { DeleteImpact } from '../../services/api';

/**
 * Diálogo de confirmação de exclusão com dry-run de dependências (GET /{id}/impacto).
 *
 * - Lista cada dependência (quantidade + exemplos) antes de o usuário confirmar.
 * - Com `allowCascade=true` (Empenho/NP/PF), confirmar chama DELETE ?cascade=true
 *   e as dependências listadas são removidas em cascata controlada (transação).
 * - Com `allowCascade=false` (Empresa, regra conservadora), se houver dependências
 *   o botão de confirmar fica desabilitado e um alerta explica o bloqueio.
 */
export function DeleteImpactDialog({
  isOpen,
  onClose,
  onConfirm,
  loading = false,
  impacto,
  titulo = 'Excluir registro',
  allowCascade = true,
  erro,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
  /** Dry-run retornado pelo endpoint de impacto (null enquanto carrega). */
  impacto: DeleteImpact | null;
  titulo?: string;
  /** Empresa = false (exclusão sempre bloqueada com dependências). */
  allowCascade?: boolean;
  erro?: string | null;
}) {
  if (!isOpen) return null;

  const dependencias = impacto?.dependencias ?? [];
  const bloqueado = !allowCascade && dependencias.length > 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={titulo}>
      {impacto ? (
        <>
          <p className="text-ui-text">
            Antes de excluir <strong>{impacto.rotulo}</strong>, verifique o que depende deste registro:
          </p>

          {dependencias.length === 0 ? (
            <Alert variant="success">Nenhuma dependência encontrada. A exclusão é segura.</Alert>
          ) : (
            <ul className="mt-2 space-y-2">
              {dependencias.map((dep) => (
                <li
                  key={dep.tipo}
                  className="rounded-ui-md border border-ui-border bg-ui-surface-2 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="warning">{dep.quantidade}</Badge>
                    <span className="text-sm font-semibold text-ui-text">{dep.descricao}</span>
                  </div>
                  {dep.exemplos.length > 0 && (
                    <p className="mt-1 text-xs text-ui-muted">Ex.: {dep.exemplos.join(', ')}</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {bloqueado && (
            <Alert variant="danger">
              Este registro possui referências e não pode ser excluído. Remova as dependências listadas primeiro.
            </Alert>
          )}
          {!bloqueado && dependencias.length > 0 && (
            <Alert variant="warning">
              Ao confirmar, as dependências acima serão removidas junto (cascata controlada em transação).
              Esta ação não pode ser desfeita.
            </Alert>
          )}
        </>
      ) : (
        <p className="text-ui-muted">Verificando dependências...</p>
      )}

      {erro && <Alert variant="danger">{erro}</Alert>}

      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          variant="danger"
          onClick={onConfirm}
          loading={loading}
          disabled={bloqueado || !impacto}
        >
          Excluir mesmo assim
        </Button>
      </div>
    </Modal>
  );
}
