/** Spinner de carregamento acessível. */
export function Spinner({ className = '', size = 'md', ariaLabel = 'Carregando' }: { className?: string; size?: 'sm' | 'md' | 'lg'; ariaLabel?: string }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-8 w-8', lg: 'h-12 w-12' };
  return (
    <div
      role="status"
      aria-label={ariaLabel}
      className={`flex items-center justify-center ${className}`}
    >
      <div className={`animate-spin rounded-full border-b-2 border-ui-primary ${sizes[size]}`} />
    </div>
  );
}

export default Spinner;
