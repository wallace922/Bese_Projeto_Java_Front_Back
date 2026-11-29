import { useEffect } from 'react';

/** Placeholder para telas da v2 ainda não implementadas (Fase 4). */
export function V2Placeholder({ title }: { title: string }) {
  useEffect(() => {
    console.log(`[v2] Tela "${title}" ainda não implementada (Fase 4)`);
  }, [title]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
      <h1 className="text-2xl font-bold text-ui-text">Interface v2</h1>
      <p className="mt-2 text-ui-muted">{title}</p>
      <p className="mt-4 text-sm text-ui-muted">
        Esta tela será implementada na Fase 4 do plano de implantação.
      </p>
    </div>
  );
}
