import { useState, useEffect, useMemo } from 'react';
import {
    Button, Card, SimpleGrid, Group, Stack, Text, Title, Box, ActionIcon,
    TextInput, Drawer, Badge, Divider, Loader, Alert
} from '@mantine/core';
import {
    Plus, User, Mail, Phone, MapPin, Pencil, Trash2, Search,
    History, AlertTriangle, RefreshCw
} from 'lucide-react';
import { api, type Client, type Order } from '../services/api';
import { ClientModal } from '../components/ClientModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { notifications } from '@mantine/notifications';
import { formatCurrency } from '../utils/format';
import { getOrderStatusMeta } from '../utils/orderStatus';

function Clients() {
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [search, setSearch] = useState('');

    const [modalOpened, setModalOpened] = useState(false);
    const [editingClient, setEditingClient] = useState<Client | null>(null);
    const [deleteClientId, setDeleteClientId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    // History drawer
    const [historyClient, setHistoryClient] = useState<Client | null>(null);
    const [clientOrders, setClientOrders] = useState<Order[]>([]);
    const [loadingOrders, setLoadingOrders] = useState(false);

    useEffect(() => {
        loadClients();
    }, []);

    const loadClients = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const response = await api.getClients();
            if (response.isSuccess && response.data) {
                setClients(response.data);
            }
        } catch (error) {
            console.error('Error loading clients:', error);
            setLoadError('Não foi possível carregar os clientes. Verifique a conexão com o servidor.');
        } finally {
            setLoading(false);
        }
    };

    const openHistoryDrawer = async (client: Client) => {
        setHistoryClient(client);
        setLoadingOrders(true);
        try {
            const res = await api.getClientOrders(client.id);
            if (res.isSuccess && res.data) {
                setClientOrders(res.data);
            } else {
                setClientOrders([]);
            }
        } catch (error) {
            console.error('Error loading client orders:', error);
            setClientOrders([]);
        } finally {
            setLoadingOrders(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteClientId) return;
        setDeleting(true);
        try {
            const res = await api.deleteClient(deleteClientId);
            if (!res.isSuccess) {
                throw new Error(res.message || 'Não foi possível excluir este cliente.');
            }
            setDeleteClientId(null);
            notifications.show({ title: 'Sucesso', message: 'Cliente excluído com sucesso.', color: 'emerald' });
            await loadClients();
        } catch (error) {
            console.error('Error deleting client:', error);
            setDeleteClientId(null);
            notifications.show({
                title: 'Não foi possível excluir',
                message: error instanceof Error ? error.message : 'Erro ao excluir cliente.',
                color: 'red',
                autoClose: 6000,
            });
        } finally {
            setDeleting(false);
        }
    };

    const filteredClients = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return clients;
        return clients.filter((c) =>
            c.name.toLowerCase().includes(q) ||
            (c.phone && c.phone.toLowerCase().includes(q)) ||
            (c.email && c.email.toLowerCase().includes(q)) ||
            (c.location && c.location.toLowerCase().includes(q))
        );
    }, [clients, search]);

    const totalSpent = useMemo(
        () =>
            clientOrders
                .filter((o) => o.status !== 'Cancelled')
                .reduce((acc, o) => acc + (o.totalValue || 0), 0),
        [clientOrders]
    );

    if (loading) {
        return (
            <Stack align="center" justify="center" py="xl" gap="xs">
                <Loader color="emerald" size="md" />
                <Text size="sm" c="dimmed">Carregando clientes...</Text>
            </Stack>
        );
    }

    if (loadError) {
        return (
            <Alert color="red" title="Erro ao carregar" icon={<AlertTriangle size={18} />}>
                <Stack gap="sm">
                    <Text size="sm">{loadError}</Text>
                    <Button
                        size="xs"
                        variant="light"
                        color="red"
                        w="fit-content"
                        leftSection={<RefreshCw size={14} />}
                        onClick={loadClients}
                    >
                        Tentar novamente
                    </Button>
                </Stack>
            </Alert>
        );
    }

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Box>
                    <Title order={2}>Base de Clientes</Title>
                    <Text size="sm" c="dimmed">Gerencie seus clientes e histórico de pedidos.</Text>
                </Box>
                <Button
                    leftSection={<Plus size={16} />}
                    onClick={() => {
                        setEditingClient(null);
                        setModalOpened(true);
                    }}
                >
                    Novo Cliente
                </Button>
            </Group>

            {clients.length > 0 && (
                <TextInput
                    placeholder="Buscar por nome, telefone, e-mail ou localização..."
                    leftSection={<Search size={16} />}
                    value={search}
                    onChange={(e) => setSearch(e.currentTarget.value)}
                />
            )}

            {clients.length === 0 ? (
                <Card withBorder radius="md" p="xl">
                    <Stack align="center" gap="sm">
                        <Text ta="center" c="dimmed">Nenhum cliente cadastrado ainda.</Text>
                        <Button
                            leftSection={<Plus size={16} />}
                            onClick={() => {
                                setEditingClient(null);
                                setModalOpened(true);
                            }}
                        >
                            Cadastrar primeiro cliente
                        </Button>
                    </Stack>
                </Card>
            ) : filteredClients.length === 0 ? (
                <Card withBorder radius="md" p="xl">
                    <Text ta="center" c="dimmed">Nenhum cliente encontrado para "{search}".</Text>
                </Card>
            ) : (
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                    {filteredClients.map((client) => (
                        <Card key={client.id} withBorder radius="md" p="lg">
                            <Group justify="space-between" align="flex-start" mb="md" wrap="nowrap" gap="xs">
                                <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                                    <Box
                                        style={{
                                            width: 40,
                                            height: 40,
                                            borderRadius: 9999,
                                            backgroundColor: '#f1f5f9',
                                            color: '#475569',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0,
                                        }}
                                    >
                                        <User size={18} />
                                    </Box>
                                    <Box style={{ minWidth: 0 }}>
                                        <Text fw={700} size="sm" truncate>{client.name}</Text>
                                        <Text size="xs" c="emerald.7" fw={600}>Cliente Ativo</Text>
                                    </Box>
                                </Group>
                                <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
                                    <ActionIcon
                                        variant="subtle"
                                        color="blue"
                                        aria-label="Editar"
                                        onClick={() => {
                                            setEditingClient(client);
                                            setModalOpened(true);
                                        }}
                                    >
                                        <Pencil size={15} />
                                    </ActionIcon>
                                    <ActionIcon
                                        variant="subtle"
                                        color="red"
                                        aria-label="Deletar"
                                        onClick={() => setDeleteClientId(client.id)}
                                    >
                                        <Trash2 size={15} />
                                    </ActionIcon>
                                </Group>
                            </Group>

                            <Stack gap={6} mb="md">
                                <Group gap={8} c="dimmed" wrap="nowrap" align="flex-start">
                                    <Phone size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                                    <Text size="xs" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{client.phone || '—'}</Text>
                                </Group>
                                <Group gap={8} c="dimmed" wrap="nowrap" align="flex-start">
                                    <Mail size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                                    <Text size="xs" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{client.email || '—'}</Text>
                                </Group>
                                <Group gap={8} c="dimmed" wrap="nowrap" align="flex-start">
                                    <MapPin size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                                    <Text size="xs" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{client.location || '—'}</Text>
                                </Group>
                            </Stack>

                            <Group justify="space-between" pt="sm" style={{ borderTop: '1px solid #e2e8f0' }}>
                                <Text size="xs" c="dimmed">
                                    Desde {client.registrationYear || new Date().getFullYear()}
                                </Text>
                                <Button
                                    variant="subtle"
                                    size="compact-xs"
                                    color="emerald"
                                    leftSection={<History size={13} />}
                                    onClick={() => openHistoryDrawer(client)}
                                >
                                    Ver Histórico
                                </Button>
                            </Group>
                        </Card>
                    ))}
                </SimpleGrid>
            )}

            <Drawer
                opened={!!historyClient}
                onClose={() => setHistoryClient(null)}
                position="right"
                size="md"
                title={
                    historyClient ? (
                        <Box>
                            <Text fw={700} size="lg">{historyClient.name}</Text>
                            <Text size="xs" c="dimmed">{historyClient.phone}</Text>
                        </Box>
                    ) : ''
                }
            >
                {historyClient && (
                    <Stack gap="md">
                        <SimpleGrid cols={2}>
                            <Card withBorder radius="md" p="sm">
                                <Text size="xs" c="dimmed">Total de Pedidos</Text>
                                <Text fw={700} size="lg">{clientOrders.length}</Text>
                            </Card>
                            <Card withBorder radius="md" p="sm">
                                <Text size="xs" c="dimmed">Total Gasto</Text>
                                <Text fw={700} size="lg" c="emerald.7">{formatCurrency(totalSpent)}</Text>
                            </Card>
                        </SimpleGrid>

                        <Divider />

                        {loadingOrders ? (
                            <Group justify="center" py="lg">
                                <Loader size="sm" color="emerald" />
                            </Group>
                        ) : clientOrders.length === 0 ? (
                            <Text size="sm" c="dimmed" ta="center" py="lg">
                                Este cliente ainda não possui pedidos registrados.
                            </Text>
                        ) : (
                            <Stack gap="xs">
                                {clientOrders.map((order) => {
                                    const meta = getOrderStatusMeta(order.status);
                                    return (
                                        <Card key={order.id} withBorder radius="md" p="sm">
                                            <Group justify="space-between" mb={4}>
                                                <Text fw={700} size="sm">
                                                    Pedido #{order.id} • {new Date(order.date).toLocaleDateString('pt-BR')}
                                                </Text>
                                                <Badge size="xs" color={meta.color} variant="light">
                                                    {meta.label}
                                                </Badge>
                                            </Group>
                                            <Text size="xs" c="dimmed" mb={6}>
                                                {order.itemsSummary}
                                            </Text>
                                            <Group justify="space-between">
                                                <Text size="xs" c="dimmed">Total</Text>
                                                <Text fw={700} size="sm" c="emerald.7">
                                                    {formatCurrency(order.totalValue)}
                                                </Text>
                                            </Group>
                                        </Card>
                                    );
                                })}
                            </Stack>
                        )}
                    </Stack>
                )}
            </Drawer>

            <ClientModal
                opened={modalOpened}
                onClose={() => setModalOpened(false)}
                client={editingClient}
                onSaved={loadClients}
            />

            <ConfirmModal
                opened={!!deleteClientId}
                onClose={() => setDeleteClientId(null)}
                onConfirm={handleDelete}
                title="Excluir Cliente"
                message="Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita."
                loading={deleting}
            />
        </Stack>
    );
}

export default Clients;
