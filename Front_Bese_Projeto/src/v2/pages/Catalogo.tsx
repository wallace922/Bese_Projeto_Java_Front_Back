import { useState } from 'react';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';
import {
  Button,
  IconButton,
  Field,
  Input,
  Select,
  Textarea,
  Badge,
  Card,
  Alert,
  Spinner,
  Skeleton,
  EmptyState,
  ErrorState,
  MaskedInput,
  CurrencyInput,
  Modal,
  ConfirmDialog,
  Drawer,
  DataTable,
  Pagination,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsPanel,
  ToastViewport,
  Breadcrumbs,
  PageHeader,
} from '../components';

/** Catálogo de componentes da v2 — só em dev. Mostra todos os componentes em claro e escuro. */
export default function Catalogo() {
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [tab, setTab] = useState<string>('a');

  const { theme, toggleTheme } = useTheme();

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-ui-bg text-ui-text p-4">
        <PageHeader
          title="Catálogo de Componentes v2"
          description="Revisão visual de todos os primitivos e componentes de dados"
          actions={
            <Button onClick={toggleTheme} variant="ghost">
              Alternar tema ({theme})
            </Button>
          }
        />

        {/* ToastViewport */}
        <ToastViewport />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* ── Botões ── */}
          <Card className="p-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Buttons</h3>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary">Primário</Button>
              <Button variant="secondary">Secundário</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Perigo</Button>
              <Button variant="primary" loading>Carregando</Button>
              <Button variant="primary" disabled>Desabilitado</Button>
              <Button size="sm">Pequeno</Button>
              <Button size="lg">Grande</Button>
            </div>
          </Card>

          {/* ── IconButton ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">IconButton</h3>
            <div className="flex gap-2">
              <IconButton ariaLabel="Fechar" variant="default">✕</IconButton>
              <IconButton ariaLabel="Excluir" variant="danger">🗑</IconButton>
            </div>
          </Card>

          {/* ── Inputs ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Entradas</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Texto" hint="Dica de preenchimento" required>
                <Input placeholder="Digite aqui" />
              </Field>
              <Field label="CNPJ">
                <MaskedInput mask="cnpj" placeholder="00.000.000/0000-00" />
              </Field>
              <Field label="Data">
                <MaskedInput mask="date" placeholder="DD/MM/AAAA" />
              </Field>
              <Field label="Moeda (D-11)">
                <CurrencyInput placeholder="0,00" />
              </Field>
              <Field label="Select">
                <Select>
                  <option>Opção 1</option>
                  <option>Opção 2</option>
                </Select>
              </Field>
              <Field label="Textarea">
                <Textarea placeholder="Texto mais longo..." rows={3} />
              </Field>
            </div>
          </Card>

          {/* ── Badges ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Badges</h3>
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">Default</Badge>
              <Badge variant="primary">Primário</Badge>
              <Badge variant="success">Sucesso</Badge>
              <Badge variant="warning">Aviso</Badge>
              <Badge variant="danger">Perigo</Badge>
              <Badge variant="info">Info</Badge>
            </div>
          </Card>

          {/* ── Alerts ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Alerts</h3>
            <Alert variant="info">Informação genérica</Alert>
            <Alert variant="success">Operação realizada com sucesso</Alert>
            <Alert variant="warning">Atenção: verifique os dados</Alert>
            <Alert variant="danger" onClose={() => {}}>
              Erro na operação
            </Alert>
          </Card>

          {/* ── Spinner/Skeleton ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Loading</h3>
            <div className="flex items-center gap-4">
              <Spinner size="md" />
              <Spinner size="lg" aria-label="Carregando..." />
            </div>
            <div className="mt-4 flex gap-4">
              <Skeleton h="16" w="full" />
              <Skeleton h="16" w="half" />
              <Skeleton h="8" w="full" />
            </div>
          </Card>

          {/* ── Empty/Error State ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Estados</h3>
            <EmptyState
              title="Nenhum registro"
              hint="Não há dados para exibir neste momento."
              actionLabel="Criar novo"
              onAction={() => {}}
            />
            <ErrorState
              title="Erro ao carregar"
              hint="Não foi possível conectar ao servidor."
              actionLabel="Tentar novamente"
              onAction={() => {}}
            />
          </Card>

          {/* ── Overlays ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Overlays</h3>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setModalOpen(true)}>Abrir Modal</Button>
              <Button onClick={() => setDrawerOpen(true)}>Abrir Drawer</Button>
              <Button onClick={() => setConfirmOpen(true)}>ConfirmDialog</Button>
            </div>

            <Modal
              isOpen={modalOpen}
              onClose={() => setModalOpen(false)}
              title="Modal de Exemplo"
            >
              <p>Este é um modal com createPortal dentro de .ui-v2.</p>
              <div className="mt-4 flex gap-2">
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancelar
                </Button>
                <Button variant="primary">Confirmar</Button>
              </div>
            </Modal>

            <Drawer
              isOpen={drawerOpen}
              onClose={() => setDrawerOpen(false)}
              title="Drawer Lateral"
              size="lg"
            >
              <p>Este é um drawer lateral direito.</p>
              <div className="mt-4">
                <Button variant="ghost" onClick={() => setDrawerOpen(false)}>
                  Fechar
                </Button>
              </div>
            </Drawer>

            <ConfirmDialog
              isOpen={confirmOpen}
              onClose={() => setConfirmOpen(false)}
              onConfirm={() => setConfirmOpen(false)}
              title="Confirmar exclusão"
              message="Esta ação não pode ser desfeita."
            />
          </Card>

          {/* ── Tabs ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Tabs</h3>
            <Tabs className="mb-4">
              <TabsList>
                <TabsTrigger
                  value="a"
                  selectedValue={tab}
                  onSelect={(v: string) => setTab(v)}
                >
                  Aba A
                </TabsTrigger>
                <TabsTrigger
                  value="b"
                  selectedValue={tab}
                  onSelect={(v: string) => setTab(v)}
                >
                  Aba B
                </TabsTrigger>
              </TabsList>
              <TabsPanel value="a" selectedValue={tab}>
                <p>Conteúdo da aba A</p>
              </TabsPanel>
              <TabsPanel value="b" selectedValue={tab}>
                <p>Conteúdo da aba B</p>
              </TabsPanel>
            </Tabs>
          </Card>

          {/* ── DataTable ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">DataTable</h3>
            <DataTable
              columns={[
                { key: 'nome', label: 'Nome' },
                { key: 'valor', label: 'Valor' },
                { key: 'status', label: 'Status' },
              ]}
              data={[
                { nome: 'Item 1', valor: '1.000,00', status: 'Ativo' },
                { nome: 'Item 2', valor: '2.500,50', status: 'Inativo' },
                { nome: 'Item 3', valor: '3.200,00', status: 'Ativo' },
              ]}
            />
          </Card>

          {/* ── Pagination ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Pagination</h3>
            <Pagination
              pageNumber={1}
              totalPages={5}
              totalElements={250}
              onPageChange={(p: number) => console.log('página', p)}
            />
          </Card>

          {/* ── Breadcrumbs ── */}
          <Card className="p-4 mt-4">
            <h3 className="text-sm font-bold text-ui-text mb-3">Breadcrumbs</h3>
            <Breadcrumbs items={[
              { label: 'Início', href: '#' },
              { label: 'Cadastros', href: '#' },
              { label: 'Empresas' },
            ]} />
          </Card>
        </div>
      </div>
    </ThemeProvider>
  );
}
