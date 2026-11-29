/** Navegação por breadcrumbs. */
export function Breadcrumbs({
  items,
  className = '',
}: {
  items: { label: string; href?: string; onClick?: () => void }[];
  className?: string;
}) {
  return (
    <nav
      className={`flex flex-wrap items-center gap-1 text-[10px] uppercase tracking-widest text-ui-muted ${className}`}
      aria-label="Breadcrumbs"
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <div key={idx} className="flex items-center gap-1">
            {!isLast && <span className="text-ui-muted">›</span>}
            {item.href || item.onClick ? (
              <button
                onClick={item.onClick}
                className="flex items-center gap-1 text-ui-primary hover:text-ui-primary-hover focus-visible:ring-2 focus-visible:ring-ui-ring"
              >
                {item.label}
              </button>
            ) : (
              <span className="text-ui-text font-medium">{item.label}</span>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export default Breadcrumbs;
