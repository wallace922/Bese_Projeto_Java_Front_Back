import { type PropsWithChildren } from 'react';

/** Card de superfície com border sutil. */
export function Card({ children, className = '' }: PropsWithChildren & { className?: string }) {
  return (
    <div
      className={`ui-card rounded-ui-lg border border-ui-border bg-ui-surface shadow-ui-sm ${className}`}
    >
      {children}
    </div>
  );
}

export default Card;
