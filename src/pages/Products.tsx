import { useState, useEffect } from 'react';
import {
    Button, TextInput, NumberInput, Select, Table, Modal, Drawer,
    Badge, Group, Stack, Card, Text, Title, ActionIcon, Box
} from '@mantine/core';
import { Plus, Search, Package, Store, Eye, Pencil, Trash2, TrendingUp, History } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { api, type Product } from '../services/api';
import { ConfirmModal } from '../components/ConfirmModal';
import { notifications } from '@mantine/notifications';

interface PurchaseHistoryItem {
    price: number;
    supplier: string;
    date: string;
}

function Products() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    // Modal Adicionar / Editar
    const [modalOpened, setModalOpened] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        name: '',
        packageQuantity: 1000,
        unit: 'g',
        supplier: '',
        price: 0,
    });

    // Drawer Detalhes
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [newPurchase, setNewPurchase] = useState({
        supplier: '',
        date: new Date().toISOString().split('T')[0],
        price: 0,
    });
    const [updatingPrice, setUpdatingPrice] = useState(false);
    const [deleteProductId, setDeleteProductId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        loadProducts();
    }, []);

    const loadProducts = async () => {
        try {
            const response = await api.getProducts();
            if (response.isSuccess && response.data) {
                setProducts(response.data);
            }
        } catch (error) {
            console.error('Error loading products:', error);
        } finally {
            setLoading(false);
        }
    };

    const openCreateModal = () => {
        setEditingProduct(null);
        setForm({ name: '', packageQuantity: 1000, unit: 'g', supplier: '', price: 0 });
        setModalOpened(true);
    };

    const openEditModal = (product: Product) => {
        setEditingProduct(product);
        setForm({
            name: product.name,
            packageQuantity: product.packageQuantity,
            unit: product.unit || 'g',
            supplier: product.supplier || '',
            price: product.price,
        });
        setModalOpened(true);
    };

    const handleSaveProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editingProduct) {
                await api.updateProduct(editingProduct.id, form);
            } else {
                await api.createProduct(form);
            }
            setModalOpened(false);
            await loadProducts();
        } catch (error) {
            console.error('Error saving product:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao salvar ingrediente.', color: 'red' });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteProductId) return;
        setDeleting(true);
        try {
            await api.deleteProduct(deleteProductId);
            if (selectedProduct?.id === deleteProductId) setSelectedProduct(null);
            setDeleteProductId(null);
            notifications.show({ title: 'Sucesso', message: 'Ingrediente excluído com sucesso.', color: 'emerald' });
            await loadProducts();
        } catch (error) {
            console.error('Error deleting product:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao excluir ingrediente.', color: 'red' });
        } finally {
            setDeleting(false);
        }
    };

    const openDetailsDrawer = (product: Product) => {
        setSelectedProduct(product);
        setNewPurchase({
            supplier: product.supplier || '',
            date: new Date().toISOString().split('T')[0],
            price: product.price,
        });
    };

    const handleUpdatePurchase = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedProduct) return;
        setUpdatingPrice(true);
        try {
            await api.updateProduct(selectedProduct.id, {
                name: selectedProduct.name,
                packageQuantity: selectedProduct.packageQuantity,
                unit: selectedProduct.unit || 'g',
                supplier: newPurchase.supplier,
                price: newPurchase.price,
            });
            await loadProducts();
            setSelectedProduct({
                ...selectedProduct,
                supplier: newPurchase.supplier,
                price: newPurchase.price,
            });
        } catch (error) {
            console.error('Error updating price:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao atualizar preço.', color: 'red' });
        } finally {
            setUpdatingPrice(false);
        }
    };

    const filteredProducts = products.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase())
    );

    const mockHistory: PurchaseHistoryItem[] = selectedProduct
        ? [
            {
                price: selectedProduct.price,
                supplier: selectedProduct.supplier || 'Fornecedor padrão',
                date: new Date().toLocaleDateString('pt-BR'),
            },
        ]
        : [];

    if (loading) {
        return <Text ta="center" py="xl" c="dimmed">Carregando ingredientes...</Text>;
    }

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center">
                <Box>
                    <Title order={2}>Ingredientes & Estoque</Title>
                    <Text size="sm" c="dimmed">Gerencie compras, fornecedores e histórico de preços.</Text>
                </Box>
                <Button leftSection={<Plus size={16} />} onClick={openCreateModal}>
                    Novo Produto
                </Button>
            </Group>

            <Card withBorder radius="md" p="md">
                <TextInput
                    placeholder="Buscar ingrediente por nome..."
                    leftSection={<Search size={16} />}
                    value={search}
                    onChange={(e) => setSearch(e.currentTarget.value)}
                    mb="md"
                />

                {filteredProducts.length === 0 ? (
                    <Text ta="center" py="xl" c="dimmed">
                        Nenhum ingrediente encontrado.
                    </Text>
                ) : (
                    <Table highlightOnHover verticalSpacing="sm">
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>Produto</Table.Th>
                                <Table.Th>Último Fornecedor</Table.Th>
                                <Table.Th>Embalagem</Table.Th>
                                <Table.Th>Preço Atual</Table.Th>
                                <Table.Th style={{ textAlign: 'right' }}>Ações</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {filteredProducts.map((product) => {
                                const unit = product.unit || 'g';
                                const unitPrice = product.packageQuantity > 0
                                    ? product.price / product.packageQuantity
                                    : 0;

                                return (
                                    <Table.Tr key={product.id}>
                                        <Table.Td>
                                            <Group gap="sm">
                                                <Box
                                                    style={{
                                                        width: 34,
                                                        height: 34,
                                                        borderRadius: 8,
                                                        backgroundColor: '#ecfdf5',
                                                        color: '#059669',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                    }}
                                                >
                                                    <Package size={16} />
                                                </Box>
                                                <Box>
                                                    <Text fw={600} size="sm">{product.name}</Text>
                                                    <Text size="xs" c="dimmed">Ref: {product.id}</Text>
                                                </Box>
                                            </Group>
                                        </Table.Td>
                                        <Table.Td>
                                            <Group gap={6} c="dimmed">
                                                <Store size={14} />
                                                <Text size="sm">{product.supplier || '—'}</Text>
                                            </Group>
                                        </Table.Td>
                                        <Table.Td>
                                            <Badge variant="light" color="gray" radius="sm">
                                                {product.packageQuantity} {unit}
                                            </Badge>
                                        </Table.Td>
                                        <Table.Td>
                                            <Text fw={700} size="sm" c="emerald.7">
                                                R$ {product.price.toFixed(2)}
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                                R$ {unitPrice.toFixed(4)} / {unit}
                                            </Text>
                                        </Table.Td>
                                        <Table.Td>
                                            <Group gap="xs" justify="flex-end">
                                                <Button
                                                    variant="subtle"
                                                    size="xs"
                                                    leftSection={<Eye size={14} />}
                                                    onClick={() => openDetailsDrawer(product)}
                                                >
                                                    Ver Detalhes
                                                </Button>
                                                <ActionIcon
                                                    variant="subtle"
                                                    color="blue"
                                                    aria-label="Editar"
                                                    onClick={() => openEditModal(product)}
                                                >
                                                    <Pencil size={16} />
                                                </ActionIcon>
                                                <ActionIcon
                                                    variant="subtle"
                                                    color="red"
                                                    aria-label="Deletar"
                                                    onClick={() => setDeleteProductId(product.id)}
                                                >
                                                    <Trash2 size={16} />
                                                </ActionIcon>
                                            </Group>
                                        </Table.Td>
                                    </Table.Tr>
                                );
                            })}
                        </Table.Tbody>
                    </Table>
                )}
            </Card>

            {/* Modal Adicionar / Editar Ingrediente */}
            <Modal
                opened={modalOpened}
                onClose={() => setModalOpened(false)}
                title={editingProduct ? 'Editar Ingrediente' : 'Adicionar Ingrediente'}
                centered
            >
                <form onSubmit={handleSaveProduct}>
                    <Stack gap="sm">
                        <TextInput
                            label="Nome"
                            placeholder="Ex: Farinha de Trigo"
                            required
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.currentTarget.value })}
                        />
                        <Group grow>
                            <NumberInput
                                label="Qtd. Embalagem"
                                min={1}
                                required
                                value={form.packageQuantity}
                                onChange={(val) => setForm({ ...form, packageQuantity: Number(val) || 0 })}
                            />
                            <Select
                                label="Unidade"
                                data={[
                                    { value: 'g', label: 'Gramas (g)' },
                                    { value: 'kg', label: 'Quilogramas (kg)' },
                                    { value: 'ml', label: 'Mililitros (ml)' },
                                    { value: 'l', label: 'Litros (l)' },
                                    { value: 'un', label: 'Unidade (un)' },
                                ]}
                                value={form.unit}
                                onChange={(val) => setForm({ ...form, unit: val || 'g' })}
                            />
                        </Group>
                        <TextInput
                            label="Estabelecimento (Fornecedor)"
                            placeholder="Ex: Atacadão"
                            value={form.supplier}
                            onChange={(e) => setForm({ ...form, supplier: e.currentTarget.value })}
                        />
                        <NumberInput
                            label="Preço Pago (R$)"
                            decimalScale={2}
                            fixedDecimalScale
                            min={0}
                            required
                            value={form.price}
                            onChange={(val) => setForm({ ...form, price: Number(val) || 0 })}
                        />
                        <Group justify="flex-end" mt="md">
                            <Button variant="default" onClick={() => setModalOpened(false)} disabled={saving}>
                                Cancelar
                            </Button>
                            <Button type="submit" loading={saving}>
                                Salvar
                            </Button>
                        </Group>
                    </Stack>
                </form>
            </Modal>

            {/* Drawer Detalhes do Ingrediente */}
            <Drawer
                opened={!!selectedProduct}
                onClose={() => setSelectedProduct(null)}
                position="right"
                size="md"
                title={
                    selectedProduct ? (
                        <Box>
                            <Text fw={700} size="lg">{selectedProduct.name}</Text>
                            <Text size="xs" c="dimmed">
                                Embalagem: {selectedProduct.packageQuantity} {selectedProduct.unit || 'g'}
                            </Text>
                        </Box>
                    ) : ''
                }
            >
                {selectedProduct && (
                    <Stack gap="lg">
                        <Box>
                            <Group gap={6} mb="xs">
                                <TrendingUp size={15} color="#059669" />
                                <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                                    Evolução de Preço
                                </Text>
                            </Group>
                            <Card withBorder radius="md" p="sm" style={{ height: 150 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={mockHistory}>
                                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} width={40} />
                                        <Tooltip />
                                        <Line type="monotone" dataKey="price" stroke="#059669" strokeWidth={2} dot />
                                    </LineChart>
                                </ResponsiveContainer>
                            </Card>
                        </Box>

                        <Card withBorder radius="md" p="md">
                            <Text fw={600} size="sm" mb="sm">Registrar Nova Compra</Text>
                            <form onSubmit={handleUpdatePurchase}>
                                <Stack gap="sm">
                                    <TextInput
                                        label="Estabelecimento / Fornecedor"
                                        placeholder="Ex: Atacadão..."
                                        value={newPurchase.supplier}
                                        onChange={(e) => setNewPurchase({ ...newPurchase, supplier: e.currentTarget.value })}
                                    />
                                    <Group grow>
                                        <TextInput
                                            label="Data da Compra"
                                            type="date"
                                            value={newPurchase.date}
                                            onChange={(e) => setNewPurchase({ ...newPurchase, date: e.currentTarget.value })}
                                        />
                                        <NumberInput
                                            label="Preço Pago (R$)"
                                            decimalScale={2}
                                            fixedDecimalScale
                                            min={0}
                                            value={newPurchase.price}
                                            onChange={(val) => setNewPurchase({ ...newPurchase, price: Number(val) || 0 })}
                                        />
                                    </Group>
                                    <Button type="submit" fullWidth loading={updatingPrice}>
                                        Atualizar Preço e Estoque
                                    </Button>
                                </Stack>
                            </form>
                        </Card>

                        <Box>
                            <Group gap={6} mb="xs">
                                <History size={15} color="#059669" />
                                <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                                    Histórico de Compras
                                </Text>
                            </Group>
                            <Stack gap="xs">
                                {mockHistory.map((item, idx) => (
                                    <Card key={idx} withBorder radius="md" p="sm">
                                        <Group justify="space-between">
                                            <Box>
                                                <Text fw={700} size="sm">R$ {item.price.toFixed(2)}</Text>
                                                <Text size="xs" c="dimmed">{item.supplier}</Text>
                                            </Box>
                                            <Text size="xs" c="dimmed">{item.date}</Text>
                                        </Group>
                                    </Card>
                                ))}
                            </Stack>
                        </Box>
                    </Stack>
                )}
            </Drawer>

            <ConfirmModal
                opened={!!deleteProductId}
                onClose={() => setDeleteProductId(null)}
                onConfirm={handleDelete}
                title="Excluir Ingrediente"
                message="Tem certeza que deseja excluir este ingrediente? Esta ação não pode ser desfeita."
                loading={deleting}
            />
        </Stack>
    );
}

export default Products;
