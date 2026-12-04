import { useState, useEffect } from 'react';
import {
    Button, Card, Table, Badge, Group, Stack, Text, Title, Box,
    Select, NumberInput, Grid, ActionIcon, Divider
} from '@mantine/core';
import { Plus, ShoppingBag, User, Trash2, CheckCircle, X } from 'lucide-react';
import { notifications } from '@mantine/notifications';
import { api, type Order, type Recipe, type Client } from '../services/api';
import { ClientModal } from '../components/ClientModal';

interface CartItem {
    recipe: Recipe;
    quantity: number;
}

function Orders() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);

    // PDV state
    const [isCreating, setIsCreating] = useState(false);
    const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
    const [qty, setQty] = useState(1);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
    const [platform, setPlatform] = useState('direct');
    const [deliveryFee, setDeliveryFee] = useState(0);
    const [submitting, setSubmitting] = useState(false);

    // Client modal
    const [clientModalOpened, setClientModalOpened] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [ordersRes, recipesRes, clientsRes] = await Promise.all([
                api.getOrders(),
                api.getRecipes(),
                api.getClients(),
            ]);
            if (ordersRes.isSuccess && ordersRes.data) setOrders(ordersRes.data);
            if (recipesRes.isSuccess && recipesRes.data) setRecipes(recipesRes.data);
            if (clientsRes.isSuccess && clientsRes.data) setClients(clientsRes.data);
        } catch (error) {
            console.error('Error loading orders data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddToCart = () => {
        if (!selectedRecipeId) return;
        const recipe = recipes.find((r) => String(r.id) === selectedRecipeId);
        if (!recipe) return;

        setCart((prev) => {
            const existing = prev.find((i) => i.recipe.id === recipe.id);
            if (existing) {
                return prev.map((i) =>
                    i.recipe.id === recipe.id ? { ...i, quantity: i.quantity + qty } : i
                );
            }
            return [...prev, { recipe, quantity: qty }];
        });
        setSelectedRecipeId(null);
        setQty(1);
    };

    const handleRemoveFromCart = (recipeId: number) => {
        setCart((prev) => prev.filter((i) => i.recipe.id !== recipeId));
    };

    const subtotal = cart.reduce((acc, item) => {
        const price = item.recipe.finalPrice || item.recipe.suggestedPrice || item.recipe.cost || 0;
        return acc + price * item.quantity;
    }, 0);

    const platformFeeRate = platform === 'ifood' ? 0.12 : 0;
    const totalFees = subtotal * platformFeeRate;
    const totalCharge = subtotal + deliveryFee;
    const totalCost = cart.reduce((acc, item) => acc + (item.recipe.cost || 0) * item.quantity, 0);
    const netProfit = subtotal - totalCost - totalFees;

    const handleFinishOrder = async () => {
        if (!selectedClientId || cart.length === 0) {
            notifications.show({
                title: 'Atenção',
                message: 'Selecione um cliente e adicione pelo menos um item ao carrinho.',
                color: 'yellow',
            });
            return;
        }
        setSubmitting(true);
        try {
            await api.createOrder({
                clientId: Number(selectedClientId),
                recipeId: cart[0].recipe.id,
                date: new Date().toISOString(),
            });
            setCart([]);
            setSelectedClientId(null);
            setDeliveryFee(0);
            setIsCreating(false);
            notifications.show({ title: 'Sucesso', message: 'Pedido finalizado com sucesso!', color: 'emerald' });
            await loadData();
        } catch (error) {
            console.error('Error creating order:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao finalizar pedido.', color: 'red' });
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <Text ta="center" py="xl" c="dimmed">Carregando pedidos...</Text>;
    }

    if (isCreating) {
        return (
            <Stack gap="lg">
                <Group justify="space-between" align="center">
                    <Title order={2}>Novo Pedido (PDV)</Title>
                    <Button variant="default" leftSection={<X size={16} />} onClick={() => setIsCreating(false)}>
                        Cancelar
                    </Button>
                </Group>

                <Grid>
                    <Grid.Col span={{ base: 12, md: 8 }}>
                        <Stack gap="md">
                            <Card withBorder radius="md" p="md">
                                <Group gap={8} mb="sm">
                                    <ShoppingBag size={18} color="#059669" />
                                    <Text fw={700} size="sm">Adicionar Produtos</Text>
                                </Group>
                                <Group align="flex-end">
                                    <Select
                                        style={{ flex: 1 }}
                                        placeholder="Selecione uma receita..."
                                        data={recipes.map((r) => ({
                                            value: String(r.id),
                                            label: `${r.name} — R$ ${(r.finalPrice || r.suggestedPrice || r.cost || 0).toFixed(2)}`,
                                        }))}
                                        value={selectedRecipeId}
                                        onChange={setSelectedRecipeId}
                                        searchable
                                    />
                                    <NumberInput
                                        w={90}
                                        min={1}
                                        value={qty}
                                        onChange={(val) => setQty(Number(val) || 1)}
                                    />
                                    <Button onClick={handleAddToCart} disabled={!selectedRecipeId}>
                                        <Plus size={16} />
                                    </Button>
                                </Group>
                            </Card>

                            <Card withBorder radius="md" p="md">
                                {cart.length === 0 ? (
                                    <Stack align="center" py="xl" c="dimmed" gap="xs">
                                        <ShoppingBag size={32} opacity={0.4} />
                                        <Text size="sm">O carrinho está vazio</Text>
                                    </Stack>
                                ) : (
                                    <Table verticalSpacing="sm">
                                        <Table.Thead>
                                            <Table.Tr>
                                                <Table.Th>Item</Table.Th>
                                                <Table.Th>Qtd</Table.Th>
                                                <Table.Th>Subtotal</Table.Th>
                                                <Table.Th />
                                            </Table.Tr>
                                        </Table.Thead>
                                        <Table.Tbody>
                                            {cart.map((item) => {
                                                const price = item.recipe.finalPrice || item.recipe.suggestedPrice || item.recipe.cost || 0;
                                                return (
                                                    <Table.Tr key={item.recipe.id}>
                                                        <Table.Td>{item.recipe.name}</Table.Td>
                                                        <Table.Td>{item.quantity}</Table.Td>
                                                        <Table.Td>R$ {(price * item.quantity).toFixed(2)}</Table.Td>
                                                        <Table.Td>
                                                            <ActionIcon
                                                                variant="subtle"
                                                                color="red"
                                                                onClick={() => handleRemoveFromCart(item.recipe.id)}
                                                            >
                                                                <Trash2 size={15} />
                                                            </ActionIcon>
                                                        </Table.Td>
                                                    </Table.Tr>
                                                );
                                            })}
                                        </Table.Tbody>
                                    </Table>
                                )}
                                <Divider my="sm" />
                                <Group justify="space-between">
                                    <Text fw={600} size="sm">Total Itens</Text>
                                    <Text fw={700}>R$ {subtotal.toFixed(2)}</Text>
                                </Group>
                            </Card>
                        </Stack>
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, md: 4 }}>
                        <Stack gap="md">
                            <Card withBorder radius="md" p="md">
                                <Group justify="space-between" mb="sm">
                                    <Group gap={6}>
                                        <User size={16} color="#059669" />
                                        <Text fw={700} size="sm">Cliente *</Text>
                                    </Group>
                                    <Button
                                        variant="subtle"
                                        size="xs"
                                        onClick={() => setClientModalOpened(true)}
                                    >
                                        Novo Cliente
                                    </Button>
                                </Group>
                                <Select
                                    placeholder="Buscar cliente..."
                                    searchable
                                    data={clients.map((c) => ({
                                        value: String(c.id),
                                        label: c.name,
                                    }))}
                                    value={selectedClientId}
                                    onChange={setSelectedClientId}
                                />
                            </Card>

                            <Card withBorder radius="md" p="md">
                                <Text fw={700} size="sm" mb="sm">Taxas</Text>
                                <Stack gap="sm">
                                    <Select
                                        label="Plataforma de Venda"
                                        data={[
                                            { value: 'direct', label: 'Venda Direta (Sem taxa plataforma)' },
                                            { value: 'ifood', label: 'iFood / Delivery (12%)' },
                                        ]}
                                        value={platform}
                                        onChange={(val) => setPlatform(val || 'direct')}
                                    />
                                    <NumberInput
                                        label="Entrega (R$)"
                                        decimalScale={2}
                                        fixedDecimalScale
                                        min={0}
                                        value={deliveryFee}
                                        onChange={(val) => setDeliveryFee(Number(val) || 0)}
                                    />
                                </Stack>
                            </Card>

                            <Box className="card-dark">
                                <Stack gap="xs">
                                    <Group justify="space-between">
                                        <Text size="xs" c="gray.4">Subtotal</Text>
                                        <Text size="xs">R$ {subtotal.toFixed(2)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="xs" c="gray.4">Entrega (+)</Text>
                                        <Text size="xs">R$ {deliveryFee.toFixed(2)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="xs" c="red.4">Taxas Totais (-)</Text>
                                        <Text size="xs" c="red.4">R$ {totalFees.toFixed(2)}</Text>
                                    </Group>
                                    <Divider color="dark.5" my={4} />
                                    <Group justify="space-between" align="baseline">
                                        <Text fw={700} size="sm">Total a Cobrar</Text>
                                        <Text fw={700} size="xl" c="emerald.4">
                                            R$ {totalCharge.toFixed(2)}
                                        </Text>
                                    </Group>
                                    <Group justify="flex-end">
                                        <Text size="xs" c="gray.4">
                                            Lucro Líquido: <Text span c={netProfit >= 0 ? 'emerald.4' : 'red.4'}>R$ {netProfit.toFixed(2)}</Text>
                                        </Text>
                                    </Group>
                                    <Button
                                        fullWidth
                                        mt="sm"
                                        leftSection={<CheckCircle size={16} />}
                                        onClick={handleFinishOrder}
                                        loading={submitting}
                                        disabled={!selectedClientId || cart.length === 0}
                                    >
                                        Finalizar Pedido
                                    </Button>
                                </Stack>
                            </Box>
                        </Stack>
                    </Grid.Col>
                </Grid>

                <ClientModal
                    opened={clientModalOpened}
                    onClose={() => setClientModalOpened(false)}
                    onSaved={async (created) => {
                        await loadData();
                        if (created?.id) {
                            setSelectedClientId(String(created.id));
                        }
                    }}
                />
            </Stack>
        );
    }

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center">
                <Box>
                    <Title order={2}>Gestão de Pedidos</Title>
                    <Text size="sm" c="dimmed">Registre vendas e vincule clientes.</Text>
                </Box>
                <Button leftSection={<Plus size={16} />} onClick={() => setIsCreating(true)}>
                    Novo Pedido
                </Button>
            </Group>

            <Card withBorder radius="md" p="md">
                {orders.length === 0 ? (
                    <Text ta="center" py="xl" c="dimmed">Nenhum pedido registrado.</Text>
                ) : (
                    <Table highlightOnHover verticalSpacing="sm">
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>Data / ID</Table.Th>
                                <Table.Th>Cliente</Table.Th>
                                <Table.Th>Itens</Table.Th>
                                <Table.Th>Total Venda</Table.Th>
                                <Table.Th>Lucro Líquido</Table.Th>
                                <Table.Th>Status</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {orders.map((order) => (
                                <Table.Tr key={order.id}>
                                    <Table.Td>
                                        <Text fw={600} size="sm">
                                            {new Date(order.date).toLocaleDateString('pt-BR')}
                                        </Text>
                                        <Text size="xs" c="dimmed">#{order.id}</Text>
                                    </Table.Td>
                                    <Table.Td>
                                        <Group gap={6}>
                                            <User size={14} color="#64748b" />
                                            <Text size="sm">{order.clientName || `Cliente #${order.clientId}`}</Text>
                                        </Group>
                                    </Table.Td>
                                    <Table.Td>
                                        <Text size="sm">{order.itemsSummary || '1 item'}</Text>
                                    </Table.Td>
                                    <Table.Td>
                                        <Text fw={600} size="sm">R$ {(order.totalValue || 0).toFixed(2)}</Text>
                                    </Table.Td>
                                    <Table.Td>
                                        <Text fw={700} size="sm" c="emerald.7">
                                            R$ {(order.netProfit || 0).toFixed(2)}
                                        </Text>
                                    </Table.Td>
                                    <Table.Td>
                                        <Badge variant="light" color="emerald" radius="sm">
                                            {order.status || 'Concluído'}
                                        </Badge>
                                    </Table.Td>
                                </Table.Tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                )}
            </Card>
        </Stack>
    );
}

export default Orders;
