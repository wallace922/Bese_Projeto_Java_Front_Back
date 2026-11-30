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
    path: '/v2',
    icon: 'Home',
    group: undefined,
  },
  {
    label: 'OPERAÇÃO',
    path: '',
    group: 'OPERAÇÃO',
    children: [
      { label: 'Vínculos', path: '/v2/vinculos', icon: 'Link' },
      { label: 'Pendências de PF (PFNR)', path: '/v2/pendencias', icon: 'AlertCircle', badge: 'pfnr' },
      { label: 'Notas de Pagamento', path: '/v2/notas', icon: 'FileText', badge: 'a_pagar' },
    ],
  },
  {
    label: 'RELATÓRIOS',
    path: '',
    group: 'RELATÓRIOS',
    children: [
      { label: 'DARF mensal', path: '/v2/relatorios/darf', icon: 'FileText' },
    ],
  },
  {
    label: 'CADASTROS',
    path: '',
    group: 'CADASTROS',
    children: [
      { label: 'Empresas', path: '/v2/empresas', icon: 'Building' },
      { label: 'Empenhos', path: '/v2/empenhos', icon: 'Briefcase' },
      { label: 'Planejamento Financeiro', path: '/v2/planejamentos', icon: 'Calendar' },
      { label: 'Regras de Imposto', path: '/v2/regras-imposto', icon: 'Percent' },
    ],
  },
  {
    label: 'ADMINISTRAÇÃO',
    path: '',
    group: 'ADMINISTRAÇÃO',
    role: 'ADMIN',
    children: [
      { label: 'Usuários', path: '/v2/usuarios', icon: 'Users', role: 'ADMIN' },
    ],
  },
];
