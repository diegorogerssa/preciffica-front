import { useState, useEffect, useMemo } from 'react';
import {
    Button, Card, Table, Badge, Group, Stack, Text, Title, Box,
    Select, NumberInput, Grid, ActionIcon, Divider, Modal, TextInput,
    Loader, Alert, Tooltip, SimpleGrid, Checkbox
} from '@mantine/core';
import {
    Plus, ShoppingBag, User, Trash2, CheckCircle, X, Eye, Pencil,
    Search, AlertTriangle, RefreshCw, Printer, ChevronDown, Check
} from 'lucide-react';
import { notifications } from '@mantine/notifications';
import { api, type Order, type Recipe, type Client } from '../services/api';
import { ClientModal } from '../components/ClientModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { formatCurrency, toNumeric, DECIMAL_SEPARATORS, handleDecimalPaste } from '../utils/format';
import { ORDER_STATUS_OPTIONS, getOrderStatusMeta } from '../utils/orderStatus';
import { PrintOrdersModal } from '../components/PrintOrdersModal';
import { useRegisterUnsavedChanges } from '../contexts/unsavedChangesDef';

interface CartItem {
    recipe: Recipe;
    quantity: number;
}

function Orders() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    // List filters
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string | null>(null);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // PDV state (create or edit)
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
    const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
    const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
    const [qty, setQty] = useState<number | string>(1);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
    const [platform, setPlatform] = useState('direct');
    const [deliveryFee, setDeliveryFee] = useState<number | string>('');
    const [orderStatus, setOrderStatus] = useState('Pending');
    const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
    const [submitting, setSubmitting] = useState(false);

    const isOrderDirty = useMemo(() => {
        if (!isFormOpen) return false;
        if (!editingOrderId) {
            return cart.length > 0 || selectedClientId !== null || deliveryFee !== '';
        }
        return true;
    }, [isFormOpen, editingOrderId, cart.length, selectedClientId, deliveryFee]);

    useRegisterUnsavedChanges('orders-form', isOrderDirty);

    const handleRequestCloseOrderForm = () => {
        if (isOrderDirty) {
            setConfirmDiscardOpen(true);
            return;
        }
        setIsFormOpen(false);
        resetForm();
    };

    // Detail, delete, status modal, print selection & quick client modal
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [statusModalOrder, setStatusModalOrder] = useState<Order | null>(null);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [selectedPrintIds, setSelectedPrintIds] = useState<number[]>([]);
    const [printPreviewOrders, setPrintPreviewOrders] = useState<Order[]>([]);
    const [deleteOrderId, setDeleteOrderId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [clientModalOpened, setClientModalOpened] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        setLoadError(null);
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
            setLoadError('Não foi possível carregar os pedidos. Verifique a conexão com o servidor.');
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setEditingOrderId(null);
        setSelectedRecipeId(null);
        setQty(1);
        setCart([]);
        setSelectedClientId(null);
        setPlatform('direct');
        setDeliveryFee('');
        setOrderStatus('Pending');
        setOrderDate(new Date().toISOString().split('T')[0]);
    };

    const openCreateOrder = () => {
        resetForm();
        setIsFormOpen(true);
    };

    const openEditOrder = (order: Order) => {
        setEditingOrderId(order.id);
        setSelectedClientId(String(order.clientId));
        setPlatform(order.saleType?.toLowerCase() === 'platform' ? 'ifood' : 'direct');
        setDeliveryFee(order.deliveryFee && order.deliveryFee > 0 ? order.deliveryFee : '');
        setOrderStatus(order.status || 'Pending');
        setOrderDate(new Date(order.date).toISOString().split('T')[0]);

        const mappedCart: CartItem[] = (order.items || [])
            .map((item) => {
                const recipe = recipes.find((r) => r.id === item.recipeId) || {
                    id: item.recipeId,
                    name: item.recipeName || `Receita #${item.recipeId}`,
                    cost: item.unitCost || 0,
                    finalPrice: item.unitPrice || 0,
                };
                return { recipe, quantity: item.quantity };
            });
        setCart(mappedCart);
        setSelectedOrder(null);
        setIsFormOpen(true);
    };

    const handleAddToCart = () => {
        if (!selectedRecipeId) return;
        const recipe = recipes.find((r) => String(r.id) === selectedRecipeId);
        if (!recipe) return;
        const parsedQty = Math.max(1, Math.floor(toNumeric(qty)) || 1);

        setCart((prev) => {
            const existing = prev.find((i) => i.recipe.id === recipe.id);
            if (existing) {
                return prev.map((i) =>
                    i.recipe.id === recipe.id ? { ...i, quantity: i.quantity + parsedQty } : i
                );
            }
            return [...prev, { recipe, quantity: parsedQty }];
        });
        setSelectedRecipeId(null);
        setQty(1);
    };

    const handleUpdateCartQuantity = (recipeId: number, newQty: number | string) => {
        const safeQty = Math.max(1, Math.floor(toNumeric(newQty)) || 1);
        setCart((prev) =>
            prev.map((i) => (i.recipe.id === recipeId ? { ...i, quantity: safeQty } : i))
        );
    };

    const handleRemoveFromCart = (recipeId: number) => {
        setCart((prev) => prev.filter((i) => i.recipe.id !== recipeId));
    };

    const getRecipePrice = (r: Recipe) => {
        if (r.finalPrice && r.finalPrice > 0) return r.finalPrice;
        if (platform === 'ifood' && r.suggestedPlatformPrice && r.suggestedPlatformPrice > 0) {
            return r.suggestedPlatformPrice;
        }
        return r.suggestedPrice || r.cost || 0;
    };

    const deliveryFeeNum = toNumeric(deliveryFee);
    const subtotal = cart.reduce((acc, item) => acc + getRecipePrice(item.recipe) * item.quantity, 0);
    const totalFees = cart.reduce((acc, item) => {
        const lineSub = getRecipePrice(item.recipe) * item.quantity;
        const platFee = platform === 'ifood'
            ? lineSub * ((item.recipe.platformFeePercentage && item.recipe.platformFeePercentage > 0 ? item.recipe.platformFeePercentage : 12) / 100)
            : 0;
        const cardFee = item.recipe.cardFeePercentage ? lineSub * (item.recipe.cardFeePercentage / 100) : 0;
        return acc + platFee + cardFee;
    }, 0);
    const totalCharge = subtotal + deliveryFeeNum;
    const totalCost = cart.reduce((acc, item) => acc + (item.recipe.cost || 0) * item.quantity, 0);
    const netProfit = subtotal - totalCost - totalFees;

    const handleSaveOrder = async () => {
        if (!selectedClientId || cart.length === 0) {
            notifications.show({
                title: 'Atenção',
                message: 'Selecione um cliente e adicione pelo menos um item ao carrinho.',
                color: 'yellow',
            });
            return;
        }
        setSubmitting(true);
        const payload = {
            clientId: Number(selectedClientId),
            recipeId: cart[0].recipe.id,
            items: cart.map((c) => ({ recipeId: c.recipe.id, quantity: c.quantity })),
            saleType: platform,
            deliveryFee: deliveryFeeNum,
            date: new Date(`${orderDate}T12:00:00Z`).toISOString(),
            status: orderStatus,
        };

        try {
            if (editingOrderId) {
                await api.updateOrder(editingOrderId, payload);
                notifications.show({ title: 'Sucesso', message: 'Pedido atualizado com sucesso!', color: 'emerald' });
            } else {
                await api.createOrder(payload);
                notifications.show({ title: 'Sucesso', message: 'Pedido finalizado com sucesso!', color: 'emerald' });
            }
            resetForm();
            setIsFormOpen(false);
            await loadData();
        } catch (error) {
            console.error('Error saving order:', error);
            notifications.show({
                title: 'Erro',
                message: error instanceof Error ? error.message : 'Erro ao salvar pedido.',
                color: 'red',
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleQuickStatusChange = async (orderId: number, newStatus: string | null) => {
        if (!newStatus) return;
        setUpdatingStatus(true);
        try {
            await api.updateOrderStatus(orderId, newStatus);
            setOrders((prev) =>
                prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
            );
            if (selectedOrder?.id === orderId) {
                setSelectedOrder({ ...selectedOrder, status: newStatus });
            }
            setStatusModalOrder(null);
            notifications.show({
                title: 'Status atualizado',
                message: `Pedido #${orderId} atualizado para ${getOrderStatusMeta(newStatus).label}.`,
                color: 'emerald',
            });
        } catch (error) {
            console.error('Error updating status:', error);
            notifications.show({
                title: 'Erro',
                message: error instanceof Error ? error.message : 'Erro ao atualizar status.',
                color: 'red',
            });
        } finally {
            setUpdatingStatus(false);
        }
    };

    const togglePrintSelection = (orderId: number) => {
        setSelectedPrintIds((prev) =>
            prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
        );
    };

    const handlePrintOrders = (ordersToPrint: Order[]) => {
        if (ordersToPrint.length === 0) {
            notifications.show({
                title: 'Atenção',
                message: 'Nenhum pedido disponível para impressão.',
                color: 'yellow',
            });
            return;
        }
        setSelectedOrder(null);
        setPrintPreviewOrders(ordersToPrint);
    };

    const handleDeleteOrder = async () => {
        if (!deleteOrderId) return;
        setDeleting(true);
        try {
            const res = await api.deleteOrder(deleteOrderId);
            if (!res.isSuccess) {
                throw new Error(res.message || 'Não foi possível excluir este pedido.');
            }
            setDeleteOrderId(null);
            if (selectedOrder?.id === deleteOrderId) setSelectedOrder(null);
            notifications.show({ title: 'Sucesso', message: 'Pedido excluído com sucesso.', color: 'emerald' });
            await loadData();
        } catch (error) {
            console.error('Error deleting order:', error);
            setDeleteOrderId(null);
            notifications.show({
                title: 'Não foi possível excluir',
                message: error instanceof Error ? error.message : 'Erro ao excluir pedido.',
                color: 'red',
                autoClose: 6000,
            });
        } finally {
            setDeleting(false);
        }
    };

    const filteredOrders = useMemo(() => {
        const q = search.trim().toLowerCase();
        return orders.filter((o) => {
            if (statusFilter && o.status !== statusFilter) return false;
            if (startDate && new Date(o.date) < new Date(`${startDate}T00:00:00`)) return false;
            if (endDate && new Date(o.date) > new Date(`${endDate}T23:59:59`)) return false;
            if (q) {
                const matchClient = (o.clientName || '').toLowerCase().includes(q);
                const matchItems = (o.itemsSummary || '').toLowerCase().includes(q);
                const matchId = String(o.id).includes(q);
                if (!matchClient && !matchItems && !matchId) return false;
            }
            return true;
        });
    }, [orders, search, statusFilter, startDate, endDate]);

    if (loading) {
        return (
            <Stack align="center" justify="center" py="xl" gap="xs">
                <Loader color="emerald" size="md" />
                <Text size="sm" c="dimmed">Carregando pedidos...</Text>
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
                        onClick={loadData}
                    >
                        Tentar novamente
                    </Button>
                </Stack>
            </Alert>
        );
    }

    if (isFormOpen) {
        return (
            <Stack gap="lg" className="has-sticky-form-bar">
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                    <Title order={2}>
                        {editingOrderId ? `Editar Pedido #${editingOrderId}` : 'Novo Pedido (PDV)'}
                    </Title>
                    <Button
                        variant="default"
                        leftSection={<X size={16} />}
                        onClick={handleRequestCloseOrderForm}
                    >
                        Cancelar
                    </Button>
                </Group>

                <Grid>
                    <Grid.Col span={{ base: 12, md: 8 }}>
                        <Stack gap="md">
                            <Card withBorder radius="md" p="md">
                                <Group gap={8} mb="sm">
                                    <ShoppingBag size={18} color="#059669" />
                                    <Text fw={700} size="sm">Adicionar Receitas</Text>
                                </Group>
                                <Group align="flex-end" wrap="wrap" gap="xs">
                                    <Select
                                        w={{ base: '100%', sm: 'auto' }}
                                        style={{ flex: 1, minWidth: 200 }}
                                        placeholder="Selecione uma receita..."
                                        data={recipes.map((r) => ({
                                            value: String(r.id),
                                            label: `${r.name} — ${formatCurrency(getRecipePrice(r))}`,
                                        }))}
                                        value={selectedRecipeId}
                                        onChange={setSelectedRecipeId}
                                        searchable
                                        nothingFoundMessage="Nenhuma receita encontrada"
                                    />
                                    <NumberInput
                                        w={{ base: 'calc(100% - 56px)', sm: 90 }}
                                        min={1}
                                        max={1000000}
                                        allowDecimal={false}
                                        placeholder="1"
                                        inputMode="numeric"
                                        value={qty}
                                        onChange={setQty}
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
                                    <>
                                        {/* Desktop Cart Table */}
                                        <Box visibleFrom="sm">
                                            <Table verticalSpacing="sm">
                                                <Table.Thead>
                                                    <Table.Tr>
                                                        <Table.Th>Item</Table.Th>
                                                        <Table.Th>Qtd</Table.Th>
                                                        <Table.Th>Unitário</Table.Th>
                                                        <Table.Th>Subtotal</Table.Th>
                                                        <Table.Th />
                                                    </Table.Tr>
                                                </Table.Thead>
                                                <Table.Tbody>
                                                    {cart.map((item) => {
                                                        const price = getRecipePrice(item.recipe);
                                                        return (
                                                            <Table.Tr key={item.recipe.id}>
                                                                <Table.Td>{item.recipe.name}</Table.Td>
                                                                <Table.Td>
                                                                    <NumberInput
                                                                        size="xs"
                                                                        w={75}
                                                                        min={1}
                                                                        max={1000000}
                                                                        allowDecimal={false}
                                                                        inputMode="numeric"
                                                                        value={item.quantity}
                                                                        onChange={(val) =>
                                                                            handleUpdateCartQuantity(item.recipe.id, val)
                                                                        }
                                                                    />
                                                                </Table.Td>
                                                                <Table.Td>{formatCurrency(price)}</Table.Td>
                                                                <Table.Td fw={600}>{formatCurrency(price * item.quantity)}</Table.Td>
                                                                <Table.Td>
                                                                    <ActionIcon
                                                                        variant="subtle"
                                                                        color="red"
                                                                        aria-label="Remover item"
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
                                        </Box>

                                        {/* Mobile Cart Cards (no horizontal scroll) */}
                                        <Stack hiddenFrom="sm" gap="xs">
                                            {cart.map((item) => {
                                                const price = getRecipePrice(item.recipe);
                                                return (
                                                    <Card key={item.recipe.id} withBorder radius="md" p="xs">
                                                        <Group justify="space-between" wrap="nowrap" mb={6}>
                                                            <Text fw={600} size="sm" truncate>{item.recipe.name}</Text>
                                                            <ActionIcon
                                                                variant="light"
                                                                color="red"
                                                                size="sm"
                                                                aria-label="Remover item"
                                                                onClick={() => handleRemoveFromCart(item.recipe.id)}
                                                            >
                                                                <Trash2 size={14} />
                                                            </ActionIcon>
                                                        </Group>
                                                        <Group justify="space-between" align="center">
                                                            <Group gap={6}>
                                                                <Text size="xs" c="dimmed">Qtd:</Text>
                                                                <NumberInput
                                                                    size="xs"
                                                                    w={75}
                                                                    min={1}
                                                                    max={1000000}
                                                                    allowDecimal={false}
                                                                    inputMode="numeric"
                                                                    value={item.quantity}
                                                                    onChange={(val) =>
                                                                        handleUpdateCartQuantity(item.recipe.id, val)
                                                                    }
                                                                />
                                                            </Group>
                                                            <Box style={{ textAlign: 'right' }}>
                                                                <Text size="xs" c="dimmed">{formatCurrency(price)}/un</Text>
                                                                <Text fw={700} size="sm" c="emerald.7">
                                                                    {formatCurrency(price * item.quantity)}
                                                                </Text>
                                                            </Box>
                                                        </Group>
                                                    </Card>
                                                );
                                            })}
                                        </Stack>
                                    </>
                                )}
                                <Divider my="sm" />
                                <Group justify="space-between">
                                    <Text fw={600} size="sm">Total Itens</Text>
                                    <Text fw={700}>{formatCurrency(subtotal)}</Text>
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
                                <Text fw={700} size="sm" mb="sm">Detalhes e Taxas</Text>
                                <Stack gap="sm">
                                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
                                        <TextInput
                                            label="Data"
                                            type="date"
                                            value={orderDate}
                                            onChange={(e) => setOrderDate(e.currentTarget.value)}
                                        />
                                        <Select
                                            label="Status"
                                            data={ORDER_STATUS_OPTIONS}
                                            value={orderStatus}
                                            onChange={(val) => setOrderStatus(val || 'Pending')}
                                        />
                                    </SimpleGrid>
                                    <Select
                                        label="Plataforma de Venda"
                                        data={[
                                            { value: 'direct', label: 'Venda Direta (Sem taxa plataforma)' },
                                            { value: 'ifood', label: 'iFood / Delivery (Taxa plataforma)' },
                                        ]}
                                        value={platform}
                                        onChange={(val) => setPlatform(val || 'direct')}
                                    />
                                    <NumberInput
                                        label="Entrega (R$)"
                                        placeholder="0,00"
                                        decimalScale={2}
                                        decimalSeparator=","
                                        allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                        onPaste={handleDecimalPaste}
                                        inputMode="decimal"
                                        min={0}
                                        max={1000000}
                                        value={deliveryFee}
                                        onChange={setDeliveryFee}
                                    />
                                </Stack>
                            </Card>

                            <Box className="card-dark">
                                <Stack gap="xs">
                                    <Group justify="space-between">
                                        <Text size="xs" c="gray.4">Subtotal</Text>
                                        <Text size="xs">{formatCurrency(subtotal)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="xs" c="gray.4">Entrega (+)</Text>
                                        <Text size="xs">{formatCurrency(deliveryFeeNum)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="xs" c="red.4">Taxas Totais (-)</Text>
                                        <Text size="xs" c="red.4">{formatCurrency(totalFees)}</Text>
                                    </Group>
                                    <Divider color="dark.5" my={4} />
                                    <Group justify="space-between" align="baseline">
                                        <Text fw={700} size="sm">Total a Cobrar</Text>
                                        <Text fw={700} size="xl" c="emerald.4">
                                            {formatCurrency(totalCharge)}
                                        </Text>
                                    </Group>
                                    <Group justify="flex-end">
                                        <Text size="xs" c="gray.4">
                                            Lucro Líquido:{' '}
                                            <Text span c={netProfit >= 0 ? 'emerald.4' : 'red.4'}>
                                                {formatCurrency(netProfit)}
                                            </Text>
                                        </Text>
                                    </Group>
                                    <Button
                                        fullWidth
                                        mt="sm"
                                        visibleFrom="md"
                                        leftSection={<CheckCircle size={16} />}
                                        onClick={handleSaveOrder}
                                        loading={submitting}
                                        disabled={!selectedClientId || cart.length === 0}
                                    >
                                        {editingOrderId ? 'Salvar Alterações' : 'Finalizar Pedido'}
                                    </Button>
                                </Stack>
                            </Box>
                        </Stack>
                    </Grid.Col>
                </Grid>

                {/* Mobile sticky action bar */}
                <Box className="form-sticky-bar" hiddenFrom="md">
                    <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
                        <Box>
                            <Text size="xs" c="dimmed">Total a Cobrar</Text>
                            <Text fw={700} size="md" c="emerald.7">{formatCurrency(totalCharge)}</Text>
                        </Box>
                        <Button
                            leftSection={<CheckCircle size={16} />}
                            onClick={handleSaveOrder}
                            loading={submitting}
                            disabled={!selectedClientId || cart.length === 0}
                        >
                            {editingOrderId ? 'Salvar' : 'Finalizar'}
                        </Button>
                    </Group>
                </Box>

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
                <ConfirmModal
                    opened={confirmDiscardOpen}
                    onClose={() => setConfirmDiscardOpen(false)}
                    onConfirm={() => {
                        setConfirmDiscardOpen(false);
                        setIsFormOpen(false);
                        resetForm();
                    }}
                    title="Descartar alterações?"
                    message="Você tem alterações não salvas neste pedido. Se sair agora, os dados preenchidos serão perdidos."
                    confirmLabel="Descartar"
                />
            </Stack>
        );
    }

    const selectedOrdersForPrint = filteredOrders.filter((o) =>
        selectedPrintIds.includes(o.id)
    );

    const allFilteredSelected =
        filteredOrders.length > 0 &&
        filteredOrders.every((o) => selectedPrintIds.includes(o.id));

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Box>
                    <Title order={2}>Gestão de Pedidos</Title>
                    <Text size="sm" c="dimmed">Registre vendas, acompanhe status e imprima pedidos em A4.</Text>
                </Box>
                <Group gap="xs" wrap="wrap">
                    {filteredOrders.length > 0 && (
                        <Button
                            variant="default"
                            leftSection={<Printer size={16} />}
                            onClick={() =>
                                handlePrintOrders(
                                    selectedOrdersForPrint.length > 0 ? selectedOrdersForPrint : filteredOrders
                                )
                            }
                        >
                            {selectedOrdersForPrint.length > 0
                                ? `Imprimir (${selectedOrdersForPrint.length})`
                                : 'Imprimir A4'}
                        </Button>
                    )}
                    <Button leftSection={<Plus size={16} />} onClick={openCreateOrder}>
                        Novo Pedido
                    </Button>
                </Group>
            </Group>

            {selectedOrdersForPrint.length > 0 && (
                <Card withBorder radius="md" p="xs" bg="#ecfdf5" style={{ borderColor: '#a7f3d0' }}>
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Text size="xs" fw={600} c="emerald.9">
                            {selectedOrdersForPrint.length} pedido(s) selecionado(s) para impressão A4
                        </Text>
                        <Group gap="xs">
                            <Button
                                size="compact-xs"
                                variant="subtle"
                                color="gray"
                                onClick={() => setSelectedPrintIds([])}
                            >
                                Limpar seleção
                            </Button>
                            <Button
                                size="compact-xs"
                                color="emerald"
                                leftSection={<Printer size={13} />}
                                onClick={() => handlePrintOrders(selectedOrdersForPrint)}
                            >
                                Imprimir selecionados
                            </Button>
                        </Group>
                    </Group>
                </Card>
            )}

            <Card withBorder radius="md" p="md">
                <Group mb="md" gap="sm" wrap="wrap" align="flex-end">
                    <TextInput
                        placeholder="Buscar por cliente, item ou #ID..."
                        leftSection={<Search size={16} />}
                        value={search}
                        onChange={(e) => setSearch(e.currentTarget.value)}
                        w={{ base: '100%', sm: 'auto' }}
                        style={{ flex: 1, minWidth: 180 }}
                    />
                    <Select
                        placeholder="Todos os status"
                        clearable
                        w={{ base: '100%', sm: 170 }}
                        data={ORDER_STATUS_OPTIONS}
                        value={statusFilter}
                        onChange={setStatusFilter}
                    />
                    <TextInput
                        type="date"
                        aria-label="Data inicial"
                        w={{ base: 'calc(50% - 6px)', sm: 150 }}
                        value={startDate}
                        onChange={(e) => setStartDate(e.currentTarget.value)}
                    />
                    <TextInput
                        type="date"
                        aria-label="Data final"
                        w={{ base: 'calc(50% - 6px)', sm: 150 }}
                        value={endDate}
                        onChange={(e) => setEndDate(e.currentTarget.value)}
                    />
                    {(search || statusFilter || startDate || endDate) && (
                        <Button
                            variant="subtle"
                            color="gray"
                            size="xs"
                            onClick={() => {
                                setSearch('');
                                setStatusFilter(null);
                                setStartDate('');
                                setEndDate('');
                            }}
                        >
                            Limpar
                        </Button>
                    )}
                </Group>

                {orders.length === 0 ? (
                    <Stack align="center" py="xl" gap="sm">
                        <Text ta="center" c="dimmed">Nenhum pedido registrado ainda.</Text>
                        <Button leftSection={<Plus size={16} />} onClick={openCreateOrder}>
                            Registrar primeiro pedido
                        </Button>
                    </Stack>
                ) : filteredOrders.length === 0 ? (
                    <Text ta="center" py="xl" c="dimmed">Nenhum pedido encontrado com os filtros aplicados.</Text>
                ) : (
                    <>
                        {/* Desktop Orders Table */}
                        <Box visibleFrom="sm">
                            <Table.ScrollContainer minWidth={760}>
                                <Table highlightOnHover verticalSpacing="sm">
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th w={36}>
                                                <Checkbox
                                                    aria-label="Selecionar todos para impressão"
                                                    checked={allFilteredSelected}
                                                    indeterminate={selectedOrdersForPrint.length > 0 && !allFilteredSelected}
                                                    onChange={() => {
                                                        if (allFilteredSelected) {
                                                            setSelectedPrintIds([]);
                                                        } else {
                                                            setSelectedPrintIds(filteredOrders.map((o) => o.id));
                                                        }
                                                    }}
                                                />
                                            </Table.Th>
                                            <Table.Th>Data / ID</Table.Th>
                                            <Table.Th>Cliente</Table.Th>
                                            <Table.Th>Itens</Table.Th>
                                            <Table.Th>Total Venda</Table.Th>
                                            <Table.Th>Lucro Líquido</Table.Th>
                                            <Table.Th>Status</Table.Th>
                                            <Table.Th style={{ textAlign: 'right' }}>Ações</Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>
                                        {filteredOrders.map((order) => {
                                            const statusMeta = getOrderStatusMeta(order.status);
                                            const isChecked = selectedPrintIds.includes(order.id);
                                            return (
                                                <Table.Tr key={order.id}>
                                                    <Table.Td>
                                                        <Checkbox
                                                            aria-label={`Selecionar pedido #${order.id}`}
                                                            checked={isChecked}
                                                            onChange={() => togglePrintSelection(order.id)}
                                                        />
                                                    </Table.Td>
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
                                                        <Text size="sm" lineClamp={1}>{order.itemsSummary || '1 item'}</Text>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Text fw={600} size="sm">{formatCurrency(order.totalValue)}</Text>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Text
                                                            fw={700}
                                                            size="sm"
                                                            c={order.netProfit >= 0 ? 'emerald.7' : 'red.6'}
                                                        >
                                                            {formatCurrency(order.netProfit)}
                                                        </Text>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Button
                                                            variant="light"
                                                            color={statusMeta.color}
                                                            size="compact-xs"
                                                            radius="xl"
                                                            rightSection={<ChevronDown size={13} />}
                                                            onClick={() => setStatusModalOrder(order)}
                                                        >
                                                            {statusMeta.label}
                                                        </Button>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Group gap={4} justify="flex-end" wrap="nowrap">
                                                            <Tooltip label="Imprimir pedido">
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    color="emerald"
                                                                    aria-label="Imprimir pedido"
                                                                    onClick={() => handlePrintOrders([order])}
                                                                >
                                                                    <Printer size={15} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                            <Tooltip label="Ver detalhes">
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    color="gray"
                                                                    aria-label="Ver detalhes"
                                                                    onClick={() => setSelectedOrder(order)}
                                                                >
                                                                    <Eye size={15} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                            <Tooltip label="Editar pedido">
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    color="blue"
                                                                    aria-label="Editar pedido"
                                                                    onClick={() => openEditOrder(order)}
                                                                >
                                                                    <Pencil size={15} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                            <Tooltip label="Excluir pedido">
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    color="red"
                                                                    aria-label="Excluir pedido"
                                                                    onClick={() => setDeleteOrderId(order.id)}
                                                                >
                                                                    <Trash2 size={15} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                        </Group>
                                                    </Table.Td>
                                                </Table.Tr>
                                            );
                                        })}
                                    </Table.Tbody>
                                </Table>
                            </Table.ScrollContainer>
                        </Box>

                        {/* Mobile Orders Cards (zero horizontal scroll) */}
                        <Stack hiddenFrom="sm" gap="sm">
                            {filteredOrders.map((order) => {
                                const statusMeta = getOrderStatusMeta(order.status);
                                const isChecked = selectedPrintIds.includes(order.id);
                                return (
                                    <Card
                                        key={order.id}
                                        withBorder
                                        radius="md"
                                        p="sm"
                                        style={{ borderColor: isChecked ? '#059669' : undefined }}
                                    >
                                        <Group justify="space-between" align="flex-start" mb={6} gap="xs" wrap="nowrap">
                                            <Group gap="xs" align="flex-start" wrap="nowrap" style={{ minWidth: 0 }}>
                                                <Checkbox
                                                    mt={2}
                                                    aria-label={`Selecionar pedido #${order.id}`}
                                                    checked={isChecked}
                                                    onChange={() => togglePrintSelection(order.id)}
                                                />
                                                <Box style={{ minWidth: 0 }}>
                                                    <Text fw={700} size="sm">
                                                        #{order.id} • {new Date(order.date).toLocaleDateString('pt-BR')}
                                                    </Text>
                                                    <Group gap={4} wrap="nowrap">
                                                        <User size={13} color="#64748b" />
                                                        <Text size="xs" c="dimmed" truncate>
                                                            {order.clientName || `Cliente #${order.clientId}`}
                                                        </Text>
                                                    </Group>
                                                </Box>
                                            </Group>
                                            <Button
                                                variant="light"
                                                color={statusMeta.color}
                                                size="compact-xs"
                                                radius="xl"
                                                rightSection={<ChevronDown size={13} />}
                                                style={{ flexShrink: 0 }}
                                                onClick={() => setStatusModalOrder(order)}
                                            >
                                                {statusMeta.label}
                                            </Button>
                                        </Group>

                                        <Text size="xs" c="dimmed" mb="xs" lineClamp={2}>
                                            {order.itemsSummary || '1 item'}
                                        </Text>

                                        <Group justify="space-between" mb="xs">
                                            <Box>
                                                <Text size="xs" c="dimmed">Total Venda</Text>
                                                <Text fw={700} size="sm">{formatCurrency(order.totalValue)}</Text>
                                            </Box>
                                            <Box style={{ textAlign: 'right' }}>
                                                <Text size="xs" c="dimmed">Lucro Líquido</Text>
                                                <Text
                                                    fw={700}
                                                    size="sm"
                                                    c={order.netProfit >= 0 ? 'emerald.7' : 'red.6'}
                                                >
                                                    {formatCurrency(order.netProfit)}
                                                </Text>
                                            </Box>
                                        </Group>

                                        <Divider my="xs" />

                                        <Group justify="space-between" gap="xs">
                                            <Button
                                                variant="light"
                                                color="gray"
                                                size="xs"
                                                leftSection={<Eye size={14} />}
                                                onClick={() => setSelectedOrder(order)}
                                                style={{ flex: 1 }}
                                            >
                                                Detalhes
                                            </Button>
                                            <ActionIcon
                                                variant="light"
                                                color="emerald"
                                                size="lg"
                                                aria-label="Imprimir pedido"
                                                onClick={() => handlePrintOrders([order])}
                                            >
                                                <Printer size={16} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="light"
                                                color="blue"
                                                size="lg"
                                                aria-label="Editar pedido"
                                                onClick={() => openEditOrder(order)}
                                            >
                                                <Pencil size={16} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="light"
                                                color="red"
                                                size="lg"
                                                aria-label="Excluir pedido"
                                                onClick={() => setDeleteOrderId(order.id)}
                                            >
                                                <Trash2 size={16} />
                                            </ActionIcon>
                                        </Group>
                                    </Card>
                                );
                            })}
                        </Stack>
                    </>
                )}
            </Card>

            {/* Modal Detalhes do Pedido */}
            <Modal
                opened={!!selectedOrder}
                onClose={() => setSelectedOrder(null)}
                title={selectedOrder ? `Pedido #${selectedOrder.id}` : 'Detalhes do Pedido'}
                centered
                size="md"
            >
                {selectedOrder && (
                    <Stack gap="md">
                        <Group justify="space-between">
                            <Box>
                                <Text size="xs" c="dimmed">Cliente</Text>
                                <Text fw={700} size="sm">{selectedOrder.clientName}</Text>
                            </Box>
                            <Badge color={getOrderStatusMeta(selectedOrder.status).color} variant="light">
                                {getOrderStatusMeta(selectedOrder.status).label}
                            </Badge>
                        </Group>

                        <Group justify="space-between">
                            <Text size="xs" c="dimmed">
                                Data: {new Date(selectedOrder.date).toLocaleDateString('pt-BR')}
                            </Text>
                            <Badge variant="outline" color="gray" size="xs">
                                {selectedOrder.saleType === 'Platform' ? 'Plataforma / iFood' : 'Venda Direta'}
                            </Badge>
                        </Group>

                        <Divider />
                        <Box>
                            <Text fw={700} size="sm" mb="xs">Itens do Pedido</Text>
                            <Table.ScrollContainer minWidth={280}>
                                <Table verticalSpacing="xs">
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th>Receita</Table.Th>
                                            <Table.Th>Qtd</Table.Th>
                                            <Table.Th>Subtotal</Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>
                                        {(selectedOrder.items || []).map((item, idx) => (
                                            <Table.Tr key={`${item.recipeId}-${idx}`}>
                                                <Table.Td>{item.recipeName || `Receita #${item.recipeId}`}</Table.Td>
                                                <Table.Td>{item.quantity}</Table.Td>
                                                <Table.Td>{formatCurrency(item.subtotal || 0)}</Table.Td>
                                            </Table.Tr>
                                        ))}
                                    </Table.Tbody>
                                </Table>
                            </Table.ScrollContainer>
                        </Box>

                        <Divider />
                        <Stack gap={6}>
                            <Group justify="space-between">
                                <Text size="xs" c="dimmed">Taxa de Entrega</Text>
                                <Text size="xs" fw={600}>{formatCurrency(selectedOrder.deliveryFee || 0)}</Text>
                            </Group>
                            <Group justify="space-between">
                                <Text size="xs" c="dimmed">Taxas (Cartão + Plataforma)</Text>
                                <Text size="xs" c="red.6">
                                    - {formatCurrency((selectedOrder.platformFeeAmount || 0) + (selectedOrder.cardFee || 0))}
                                </Text>
                            </Group>
                            <Group justify="space-between">
                                <Text size="sm" fw={700}>Total Cobrado</Text>
                                <Text size="sm" fw={700}>{formatCurrency(selectedOrder.totalValue)}</Text>
                            </Group>
                            <Group justify="space-between">
                                <Text size="sm" fw={700}>Lucro Líquido</Text>
                                <Text size="sm" fw={700} c={selectedOrder.netProfit >= 0 ? 'emerald.7' : 'red.6'}>
                                    {formatCurrency(selectedOrder.netProfit)}
                                </Text>
                            </Group>
                        </Stack>

                        <Group justify="space-between" mt="sm" wrap="wrap" gap="xs">
                            <Button
                                variant="light"
                                color="red"
                                size="xs"
                                leftSection={<Trash2 size={14} />}
                                onClick={() => setDeleteOrderId(selectedOrder.id)}
                            >
                                Excluir
                            </Button>
                            <Group gap="xs">
                                <Button
                                    variant="default"
                                    size="xs"
                                    leftSection={<Printer size={14} />}
                                    onClick={() => handlePrintOrders([selectedOrder])}
                                >
                                    Imprimir A4
                                </Button>
                                <Button
                                    size="xs"
                                    leftSection={<Pencil size={14} />}
                                    onClick={() => openEditOrder(selectedOrder)}
                                >
                                    Editar Pedido
                                </Button>
                            </Group>
                        </Group>
                    </Stack>
                )}
            </Modal>

            {/* Modal Alterar Status (Mobile & Desktop friendly) */}
            <Modal
                opened={!!statusModalOrder}
                onClose={() => setStatusModalOrder(null)}
                title={statusModalOrder ? `Alterar Status — Pedido #${statusModalOrder.id}` : 'Alterar Status'}
                centered
                size="sm"
            >
                {statusModalOrder && (
                    <Stack gap="sm">
                        <Text size="xs" c="dimmed">
                            Cliente: <strong>{statusModalOrder.clientName}</strong>
                        </Text>
                        <Stack gap="xs">
                            {ORDER_STATUS_OPTIONS.map((opt) => {
                                const meta = getOrderStatusMeta(opt.value);
                                const isCurrent = (statusModalOrder.status || 'Pending') === opt.value;
                                return (
                                    <Button
                                        key={opt.value}
                                        variant={isCurrent ? 'filled' : 'light'}
                                        color={meta.color}
                                        size="md"
                                        fullWidth
                                        justify="space-between"
                                        rightSection={isCurrent ? <Check size={16} /> : <span />}
                                        loading={updatingStatus}
                                        onClick={() => handleQuickStatusChange(statusModalOrder.id, opt.value)}
                                    >
                                        {opt.label}
                                    </Button>
                                );
                            })}
                        </Stack>
                        <Button
                            variant="default"
                            size="xs"
                            mt="xs"
                            onClick={() => setStatusModalOrder(null)}
                            disabled={updatingStatus}
                        >
                            Cancelar
                        </Button>
                    </Stack>
                )}
            </Modal>

            <PrintOrdersModal
                orders={printPreviewOrders}
                opened={printPreviewOrders.length > 0}
                onClose={() => setPrintPreviewOrders([])}
            />

            <ConfirmModal
                opened={!!deleteOrderId}
                onClose={() => setDeleteOrderId(null)}
                onConfirm={handleDeleteOrder}
                title="Excluir Pedido"
                message="Tem certeza que deseja excluir este pedido? Esta ação não pode ser desfeita."
                loading={deleting}
            />
        </Stack>
    );
}

export default Orders;
