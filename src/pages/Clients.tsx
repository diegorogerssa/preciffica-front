import { useState, useEffect } from 'react';
import {
    Button, Card, SimpleGrid, Group, Stack, Text, Title, Box, ActionIcon
} from '@mantine/core';
import { Plus, User, Mail, Phone, MapPin, Pencil, Trash2 } from 'lucide-react';
import { api, type Client } from '../services/api';
import { ClientModal } from '../components/ClientModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { notifications } from '@mantine/notifications';

function Clients() {
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpened, setModalOpened] = useState(false);
    const [editingClient, setEditingClient] = useState<Client | null>(null);
    const [deleteClientId, setDeleteClientId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        loadClients();
    }, []);

    const loadClients = async () => {
        try {
            const response = await api.getClients();
            if (response.isSuccess && response.data) {
                setClients(response.data);
            }
        } catch (error) {
            console.error('Error loading clients:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteClientId) return;
        setDeleting(true);
        try {
            await api.deleteClient(deleteClientId);
            setDeleteClientId(null);
            notifications.show({ title: 'Sucesso', message: 'Cliente excluído com sucesso.', color: 'emerald' });
            await loadClients();
        } catch (error) {
            console.error('Error deleting client:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao excluir cliente.', color: 'red' });
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return <Text ta="center" py="xl" c="dimmed">Carregando clientes...</Text>;
    }

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center">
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

            {clients.length === 0 ? (
                <Card withBorder radius="md" p="xl">
                    <Text ta="center" c="dimmed">Nenhum cliente cadastrado.</Text>
                </Card>
            ) : (
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                    {clients.map((client) => (
                        <Card key={client.id} withBorder radius="md" p="lg">
                            <Group justify="space-between" align="flex-start" mb="md">
                                <Group gap="sm">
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
                                        }}
                                    >
                                        <User size={18} />
                                    </Box>
                                    <Box>
                                        <Text fw={700} size="sm">{client.name}</Text>
                                        <Text size="xs" c="emerald.7" fw={600}>Cliente Ativo</Text>
                                    </Box>
                                </Group>
                                <Group gap={4}>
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
                                <Group gap={8} c="dimmed">
                                    <Mail size={14} />
                                    <Text size="xs">{client.email}</Text>
                                </Group>
                                <Group gap={8} c="dimmed">
                                    <Phone size={14} />
                                    <Text size="xs">{client.phone}</Text>
                                </Group>
                                <Group gap={8} c="dimmed">
                                    <MapPin size={14} />
                                    <Text size="xs">{client.location}</Text>
                                </Group>
                            </Stack>

                            <Group justify="space-between" pt="sm" style={{ borderTop: '1px solid #e2e8f0' }}>
                                <Text size="xs" c="dimmed">
                                    Cadastrado em {client.registrationYear || new Date().getFullYear()}
                                </Text>
                                <Text size="xs" fw={600} c="emerald.7">
                                    Ver Histórico
                                </Text>
                            </Group>
                        </Card>
                    ))}
                </SimpleGrid>
            )}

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
