/** Configuração declarativa do menu de navegação da v2 (§7.1). */
export interface NavItem {
  label: string;
  path: string;
  icon?: string;
  role?: 'ADMIN' | 'USER';
  group?: string;
  badge?: 'pfnr' | 'a_pagar';
  children?: NavItem[];
}

export const NAVIGATION: NavItem[] = [
  {
    label: 'Início',
    path: '/',
    icon: 'Home',
    group: undefined,
  },
  {
    label: 'OPERAÇÃO',
    path: '',
    group: 'OPERAÇÃO',
    children: [
      { label: 'Vínculos', path: '/vinculos', icon: 'Link' },
      { label: 'Pendências de PF (PFNR)', path: '/pendencias', icon: 'AlertCircle', badge: 'pfnr' },
      { label: 'Notas de Pagamento', path: '/notas', icon: 'FileText', badge: 'a_pagar' },
    ],
  },
  {
    label: 'RELATÓRIOS',
    path: '',
    group: 'RELATÓRIOS',
    children: [
      { label: 'DARF mensal', path: '/relatorios/darf', icon: 'FileText' },
    ],
  },
  {
    label: 'CADASTROS',
    path: '',
    group: 'CADASTROS',
    children: [
      { label: 'Empresas', path: '/empresas', icon: 'Building' },
      { label: 'Empenhos', path: '/empenhos', icon: 'Briefcase' },
      { label: 'Planejamento Financeiro', path: '/planejamentos', icon: 'Calendar' },
      { label: 'Regras de Imposto', path: '/regras-imposto', icon: 'Percent' },
    ],
  },
  {
    label: 'ADMINISTRAÇÃO',
    path: '',
    group: 'ADMINISTRAÇÃO',
    role: 'ADMIN',
    children: [
      { label: 'Usuários', path: '/usuarios', icon: 'Users', role: 'ADMIN' },
    ],
  },
];
