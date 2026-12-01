import { IconButton } from './IconButton';

/** Ícone de editar (SVG inline 16px via classe .ui-icon). */
export const EditIcon = (
  <svg className="ui-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

/** Ícone de visualizar (SVG inline 16px via classe .ui-icon). */
export const ViewIcon = (
  <svg className="ui-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

/** Ícone de excluir (SVG inline 16px via classe .ui-icon). */
export const DeleteIcon = (
  <svg className="ui-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

/** Botão de ação em célula de tabela (ícone + aria-label). stopPropagation no click. */
export function ActionIcon({
  label,
  onClick,
  svg,
  variant = 'default',
  title,
}: {
  label: string;
  onClick: () => void;
  svg: React.ReactNode;
  variant?: 'default' | 'danger';
  title?: string;
}) {
  return (
    <IconButton
      ariaLabel={label}
      variant={variant}
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="p-1.5 text-ui-muted hover:text-ui-text focus-visible:ring-2 focus-visible:ring-ui-ring"
    >
      {svg}
    </IconButton>
  );
}

export default ActionIcon;
