/** Skeleton de carregamento. */
export function Skeleton({ className = '', h = '16', w = 'full' }: { className?: string; h?: string; w?: 'full' | 'half' | 'third' }) {
  const wClasses: Record<string, string> = { full: 'w-full', half: 'w-1/2', third: 'w-1/3' };
  return (
    <div
      className={`rounded-ui-sm bg-ui-surface-2 animate-pulse ${className} ${wClasses[w]}`}
      style={{ height: `${parseInt(h)}px` }}
      aria-hidden="true"
    />
  );
}

export default Skeleton;
