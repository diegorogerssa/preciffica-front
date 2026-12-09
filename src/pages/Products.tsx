import { useState, useEffect, useMemo } from 'react';
import {
    Button, TextInput, NumberInput, Select, Table, Modal, Drawer, Checkbox, SegmentedControl,
    Badge, Group, Stack, Card, Text, Title, ActionIcon, Box, Loader, Alert, SimpleGrid, Divider
} from '@mantine/core';
import {
    Plus, Search, Package, Store, Eye, Pencil, Trash2, TrendingUp,
    History, AlertTriangle, RefreshCw, Check, ChevronDown, CheckSquare, X,
    LayoutGrid, List
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { api, type Product, type PriceHistoryItem } from '../services/api';
import { ConfirmModal } from '../components/ConfirmModal';
import { notifications } from '@mantine/notifications';
import { formatCurrency, toNumeric, DECIMAL_SEPARATORS, handleDecimalPaste } from '../utils/format';
import { useRegisterUnsavedChanges } from '../contexts/unsavedChangesDef';

const UNIT_OPTIONS = [
    { value: 'g', label: 'Gramas (g)' },
    { value: 'ml', label: 'Mililitros (ml)' },
    { value: 'un', label: 'Unidade (un)' },
];

function Products() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState<string>('recent');
    const [viewMode, setViewMode] = useState<'list' | 'cards'>(() => {
        try {
            const saved = localStorage.getItem('preciffica_products_view_mode');
            return saved === 'cards' ? 'cards' : 'list';
        } catch {
            return 'list';
        }
    });

    const handleViewModeChange = (val: string) => {
        const next = val === 'cards' ? 'cards' : 'list';
        setViewMode(next);
        try {
            localStorage.setItem('preciffica_products_view_mode', next);
        } catch {
            // ignore
        }
    };

    // Modal Adicionar / Editar
    const [modalOpened, setModalOpened] = useState(false);
    const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
    const [unitModalOpened, setUnitModalOpened] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<{
        name: string;
        packageQuantity: number | string;
        unit: string;
        unitWeightGrams: number | string;
        supplier: string;
        price: number | string;
    }>({
        name: '',
        packageQuantity: '',
        unit: 'g',
        unitWeightGrams: '',
        supplier: '',
        price: '',
    });

    const isFormDirty = useMemo(() => {
        if (!modalOpened) return false;
        if (!editingProduct) {
            return (
                form.name !== '' ||
                form.packageQuantity !== '' ||
                form.unit !== 'g' ||
                form.unitWeightGrams !== '' ||
                form.supplier !== '' ||
                form.price !== ''
            );
        }
        return (
            form.name !== (editingProduct.name || '') ||
            String(form.packageQuantity) !== String(editingProduct.packageQuantity ?? '') ||
            form.unit !== (editingProduct.unit || 'g') ||
            String(form.unitWeightGrams) !== String(editingProduct.unitWeightGrams ?? '') ||
            form.supplier !== (editingProduct.supplier || '') ||
            String(form.price) !== String(editingProduct.price ?? '')
        );
    }, [modalOpened, editingProduct, form]);

    useRegisterUnsavedChanges('products-modal', isFormDirty);

    const handleRequestCloseModal = () => {
        if (isFormDirty) {
            setConfirmDiscardOpen(true);
            return;
        }
        setModalOpened(false);
    };

    // Drawer Detalhes
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [priceHistory, setPriceHistory] = useState<PriceHistoryItem[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [newPurchase, setNewPurchase] = useState<{
        supplier: string;
        date: string;
        price: number | string;
    }>({
        supplier: '',
        date: new Date().toISOString().split('T')[0],
        price: '',
    });
    const [updatingPrice, setUpdatingPrice] = useState(false);
    const [deleteProductId, setDeleteProductId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
    const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
    const [bulkDeleting, setBulkDeleting] = useState(false);

    useEffect(() => {
        loadProducts();
    }, []);

    const loadProducts = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const response = await api.getProducts();
            if (response.isSuccess && response.data) {
                setProducts(response.data);
            }
        } catch (error) {
            console.error('Error loading products:', error);
            setLoadError('Não foi possível carregar os ingredientes. Verifique a conexão com o servidor.');
        } finally {
            setLoading(false);
        }
    };

    const loadPriceHistory = async (productId: number) => {
        setLoadingHistory(true);
        try {
            const res = await api.getProductPriceHistory(productId);
            if (res.isSuccess && res.data) {
                setPriceHistory(res.data);
            } else {
                setPriceHistory([]);
            }
        } catch (error) {
            console.error('Error loading price history:', error);
            setPriceHistory([]);
        } finally {
            setLoadingHistory(false);
        }
    };

    const openCreateModal = () => {
        setEditingProduct(null);
        setForm({ name: '', packageQuantity: '', unit: 'g', unitWeightGrams: '', supplier: '', price: '' });
        setModalOpened(true);
    };

    const openEditModal = (product: Product) => {
        setEditingProduct(product);
        setForm({
            name: product.name,
            packageQuantity: product.packageQuantity,
            unit: product.unit || 'g',
            unitWeightGrams: product.unitWeightGrams && product.unitWeightGrams > 0 ? product.unitWeightGrams : '',
            supplier: product.supplier || '',
            price: product.price > 0 ? product.price : '',
        });
        setModalOpened(true);
    };

    const handleSaveProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        const pkgQty = toNumeric(form.packageQuantity);
        const priceVal = toNumeric(form.price);
        const unitWeightVal = toNumeric(form.unitWeightGrams);

        if (!form.name.trim()) {
            notifications.show({
                title: 'Atenção',
                message: 'Informe o nome do ingrediente.',
                color: 'yellow',
            });
            return;
        }

        if (pkgQty <= 0 || pkgQty > 1000000) {
            notifications.show({
                title: 'Atenção',
                message: 'A quantidade da embalagem deve estar entre 1 e 1.000.000.',
                color: 'yellow',
            });
            return;
        }

        if (priceVal <= 0) {
            notifications.show({
                title: 'Atenção',
                message: 'Informe um preço pago maior que zero (R$ 0,01 ou mais).',
                color: 'yellow',
            });
            return;
        }

        if (priceVal > 10000000) {
            notifications.show({
                title: 'Atenção',
                message: 'O preço pago não pode ultrapassar R$ 10.000.000,00.',
                color: 'yellow',
            });
            return;
        }

        setSaving(true);
        const payload = {
            name: form.name,
            packageQuantity: pkgQty,
            unit: form.unit,
            unitWeightGrams:
                form.unit === 'un' && unitWeightVal > 0
                    ? Number(unitWeightVal.toFixed(2))
                    : null,
            supplier: form.supplier,
            price: priceVal,
        };

        try {
            if (editingProduct) {
                await api.updateProduct(editingProduct.id, payload);
                notifications.show({
                    title: 'Sucesso',
                    message: 'Ingrediente atualizado com sucesso!',
                    color: 'emerald',
                });
            } else {
                await api.createProduct(payload);
                notifications.show({
                    title: 'Sucesso',
                    message: 'Ingrediente cadastrado com sucesso!',
                    color: 'emerald',
                });
            }
            setModalOpened(false);
            await loadProducts();
        } catch (error) {
            console.error('Error saving product:', error);
            notifications.show({
                title: 'Erro',
                message: error instanceof Error ? error.message : 'Erro ao salvar ingrediente.',
                color: 'red',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteProductId) return;
        setDeleting(true);
        try {
            const res = await api.deleteProduct(deleteProductId);
            if (!res.isSuccess) {
                throw new Error(res.message || 'Não foi possível excluir este ingrediente.');
            }
            if (selectedProduct?.id === deleteProductId) setSelectedProduct(null);
            setDeleteProductId(null);
            notifications.show({ title: 'Sucesso', message: 'Ingrediente excluído com sucesso.', color: 'emerald' });
            await loadProducts();
        } catch (error) {
            console.error('Error deleting product:', error);
            setDeleteProductId(null);
            notifications.show({
                title: 'Não foi possível excluir',
                message: error instanceof Error ? error.message : 'Erro ao excluir ingrediente.',
                color: 'red',
                autoClose: 6000,
            });
        } finally {
            setDeleting(false);
        }
    };

    const toggleSelectProduct = (id: number) => {
        setSelectedProductIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleBulkDeleteProducts = async () => {
        if (selectedProductIds.length === 0) return;
        setBulkDeleting(true);
        try {
            const res = await api.bulkDeleteProducts(selectedProductIds);
            if (!res.isSuccess || !res.data) {
                throw new Error(res.message || 'Erro ao excluir ingredientes selecionados.');
            }
            const { deletedCount, skippedItems } = res.data;
            if (selectedProduct && !skippedItems.some((s) => s.id === selectedProduct.id) && selectedProductIds.includes(selectedProduct.id)) {
                setSelectedProduct(null);
            }
            setBulkDeleteConfirmOpen(false);
            setSelectedProductIds([]);
            setSelectionMode(false);
            await loadProducts();

            if (skippedItems.length === 0) {
                notifications.show({
                    title: 'Exclusão concluída',
                    message: `${deletedCount} ingrediente(s) excluído(s) com sucesso.`,
                    color: 'emerald',
                });
            } else {
                const details = skippedItems
                    .slice(0, 4)
                    .map((s) => `${s.name} (${s.reason})`)
                    .join(' · ');
                const suffix = skippedItems.length > 4 ? ` e mais ${skippedItems.length - 4}` : '';
                notifications.show({
                    title: `${deletedCount} excluído(s) · ${skippedItems.length} mantido(s)`,
                    message: `Não puderam ser excluídos: ${details}${suffix}`,
                    color: deletedCount > 0 ? 'yellow' : 'red',
                    autoClose: 8000,
                });
            }
        } catch (err) {
            setBulkDeleteConfirmOpen(false);
            notifications.show({
                title: 'Não foi possível excluir',
                message: err instanceof Error ? err.message : 'Erro ao excluir ingredientes em massa.',
                color: 'red',
                autoClose: 6000,
            });
        } finally {
            setBulkDeleting(false);
        }
    };

    const openDetailsDrawer = (product: Product) => {
        setSelectedProduct(product);
        setNewPurchase({
            supplier: product.supplier || '',
            date: new Date().toISOString().split('T')[0],
            price: '',
        });
        loadPriceHistory(product.id);
    };

    const handleAddPurchase = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedProduct) return;
        const priceVal = toNumeric(newPurchase.price);
        setUpdatingPrice(true);
        try {
            await api.addProductPurchase(selectedProduct.id, {
                supplier: newPurchase.supplier,
                purchaseDate: new Date(`${newPurchase.date}T12:00:00Z`).toISOString(),
                price: priceVal,
            });
            notifications.show({
                title: 'Compra registrada',
                message: 'Preço atualizado e histórico salvo com sucesso!',
                color: 'emerald',
            });
            await loadProducts();
            await loadPriceHistory(selectedProduct.id);
            setSelectedProduct({
                ...selectedProduct,
                supplier: newPurchase.supplier || selectedProduct.supplier,
                price: priceVal,
            });
            setNewPurchase((prev) => ({ ...prev, price: '' }));
        } catch (error) {
            console.error('Error registering purchase:', error);
            notifications.show({
                title: 'Erro',
                message: error instanceof Error ? error.message : 'Erro ao registrar compra.',
                color: 'red',
            });
        } finally {
            setUpdatingPrice(false);
        }
    };

    const filteredProducts = useMemo(() => {
        const q = search.trim().toLowerCase();
        const list = products.filter((p) =>
            !q ||
            p.name.toLowerCase().includes(q) ||
            (p.supplier && p.supplier.toLowerCase().includes(q))
        );

        return [...list].sort((a, b) => {
            if (sortBy === 'recent') return b.id - a.id;
            if (sortBy === 'price_desc') return b.price - a.price;
            if (sortBy === 'price_asc') return a.price - b.price;
            if (sortBy === 'supplier') return (a.supplier || '').localeCompare(b.supplier || '', 'pt-BR');
            return a.name.localeCompare(b.name, 'pt-BR');
        });
    }, [products, search, sortBy]);

    const chartData = useMemo(
        () =>
            priceHistory.map((item) => ({
                date: new Date(item.purchaseDate).toLocaleDateString('pt-BR'),
                price: item.price,
                supplier: item.supplier,
            })),
        [priceHistory]
    );

    const reversedHistory = useMemo(() => [...priceHistory].reverse(), [priceHistory]);

    if (loading) {
        return (
            <Stack align="center" justify="center" py="xl" gap="xs">
                <Loader color="emerald" size="md" />
                <Text size="sm" c="dimmed">Carregando ingredientes...</Text>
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
                        onClick={loadProducts}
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
                    <Title order={2}>Ingredientes</Title>
                    <Text size="sm" c="dimmed">Gerencie insumos, fornecedores e histórico de preços.</Text>
                </Box>
                <Group gap="xs">
                    {products.length > 0 && (
                        <Button
                            variant={selectionMode ? 'filled' : 'default'}
                            color={selectionMode ? 'gray' : undefined}
                            leftSection={selectionMode ? <X size={15} /> : <CheckSquare size={15} />}
                            onClick={() => {
                                setSelectionMode((prev) => !prev);
                                setSelectedProductIds([]);
                            }}
                        >
                            {selectionMode ? 'Cancelar seleção' : 'Selecionar'}
                        </Button>
                    )}
                    <Button leftSection={<Plus size={16} />} onClick={openCreateModal}>
                        Novo Ingrediente
                    </Button>
                </Group>
            </Group>

            {selectionMode && (
                <Card withBorder radius="md" p="sm">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Group gap="sm" wrap="wrap">
                            <Checkbox
                                size="sm"
                                color="emerald"
                                label={`Selecionar tudo (${filteredProducts.length})`}
                                checked={
                                    filteredProducts.length > 0 &&
                                    filteredProducts.every((p) => selectedProductIds.includes(p.id))
                                }
                                indeterminate={
                                    selectedProductIds.length > 0 &&
                                    !filteredProducts.every((p) => selectedProductIds.includes(p.id))
                                }
                                onChange={(e) =>
                                    setSelectedProductIds(
                                        e.currentTarget.checked ? filteredProducts.map((p) => p.id) : []
                                    )
                                }
                            />
                            <Badge color="emerald" variant="light" size="md">
                                {selectedProductIds.length} selecionado(s)
                            </Badge>
                            {selectedProductIds.length > 0 && (
                                <Button
                                    size="compact-xs"
                                    variant="subtle"
                                    color="gray"
                                    onClick={() => setSelectedProductIds([])}
                                >
                                    Limpar seleção
                                </Button>
                            )}
                        </Group>
                        <Button
                            size="xs"
                            color="red"
                            disabled={selectedProductIds.length === 0}
                            leftSection={<Trash2 size={14} />}
                            onClick={() => setBulkDeleteConfirmOpen(true)}
                        >
                            Excluir selecionados ({selectedProductIds.length})
                        </Button>
                    </Group>
                </Card>
            )}

            <Card withBorder radius="md" p="md">
                <Group mb="md" gap="sm" wrap="wrap">
                    <TextInput
                        placeholder="Buscar por nome ou fornecedor..."
                        leftSection={<Search size={16} />}
                        value={search}
                        onChange={(e) => setSearch(e.currentTarget.value)}
                        w={{ base: '100%', sm: 'auto' }}
                        style={{ flex: 1, minWidth: 180 }}
                    />
                    <Select
                        w={{ base: '100%', sm: 200 }}
                        value={sortBy}
                        onChange={(val) => setSortBy(val || 'recent')}
                        data={[
                            { value: 'recent', label: 'Mais recentes' },
                            { value: 'name', label: 'Ordenar: Nome (A-Z)' },
                            { value: 'price_desc', label: 'Maior Preço' },
                            { value: 'price_asc', label: 'Menor Preço' },
                            { value: 'supplier', label: 'Fornecedor' },
                        ]}
                    />
                    <SegmentedControl
                        size="sm"
                        value={viewMode}
                        onChange={handleViewModeChange}
                        data={[
                            {
                                value: 'list',
                                label: (
                                    <Group gap={5} wrap="nowrap">
                                        <List size={14} />
                                        <span>Lista</span>
                                    </Group>
                                ),
                            },
                            {
                                value: 'cards',
                                label: (
                                    <Group gap={5} wrap="nowrap">
                                        <LayoutGrid size={14} />
                                        <span>Cards</span>
                                    </Group>
                                ),
                            },
                        ]}
                    />
                </Group>

                {products.length === 0 ? (
                    <Stack align="center" py="xl" gap="sm">
                        <Text ta="center" c="dimmed">Nenhum ingrediente cadastrado ainda.</Text>
                        <Button leftSection={<Plus size={16} />} onClick={openCreateModal}>
                            Cadastrar primeiro ingrediente
                        </Button>
                    </Stack>
                ) : filteredProducts.length === 0 ? (
                    <Text ta="center" py="xl" c="dimmed">
                        Nenhum ingrediente encontrado para "{search}".
                    </Text>
                ) : (
                    <>
                        {/* Lista / Tabela */}
                        {viewMode === 'list' ? (
                        <Box>
                            <Table.ScrollContainer minWidth={640}>
                                <Table highlightOnHover verticalSpacing="sm">
                                    <Table.Thead>
                                        <Table.Tr>
                                            {selectionMode && (
                                                <Table.Th w={40}>
                                                    <Checkbox
                                                        size="xs"
                                                        aria-label="Selecionar todos"
                                                        checked={
                                                            filteredProducts.length > 0 &&
                                                            filteredProducts.every((p) => selectedProductIds.includes(p.id))
                                                        }
                                                        indeterminate={
                                                            selectedProductIds.length > 0 &&
                                                            !filteredProducts.every((p) => selectedProductIds.includes(p.id))
                                                        }
                                                        onChange={(e) =>
                                                            setSelectedProductIds(
                                                                e.currentTarget.checked ? filteredProducts.map((p) => p.id) : []
                                                            )
                                                        }
                                                    />
                                                </Table.Th>
                                            )}
                                            <Table.Th>Ingrediente</Table.Th>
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
                                                    {selectionMode && (
                                                        <Table.Td>
                                                            <Checkbox
                                                                size="xs"
                                                                aria-label={`Selecionar ${product.name}`}
                                                                checked={selectedProductIds.includes(product.id)}
                                                                onChange={() => toggleSelectProduct(product.id)}
                                                            />
                                                        </Table.Td>
                                                    )}
                                                    <Table.Td>
                                                        <Group gap="sm">
                                                            <Box
                                                                style={{
                                                                    width: 34,
                                                                    height: 34,
                                                                    flexShrink: 0,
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
                                                            <Box style={{ minWidth: 0, maxWidth: 260 }}>
                                                                <Text fw={600} size="sm" truncate title={product.name}>{product.name}</Text>
                                                                <Text size="xs" c="dimmed">Ref: #{product.id}</Text>
                                                            </Box>
                                                        </Group>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Group gap={6} c="dimmed" wrap="nowrap">
                                                            <Store size={14} style={{ flexShrink: 0 }} />
                                                            <Text size="sm" truncate maw={180} title={product.supplier || undefined}>{product.supplier || '—'}</Text>
                                                        </Group>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Group gap={6} wrap="wrap">
                                                            <Badge variant="light" color="gray" radius="sm">
                                                                {product.packageQuantity} {unit}
                                                            </Badge>
                                                            {unit === 'un' && (product.unitWeightGrams || 0) > 0 && (
                                                                <Badge variant="light" color="emerald" radius="sm" size="xs">
                                                                    ~{product.unitWeightGrams}g/un
                                                                </Badge>
                                                            )}
                                                        </Group>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Text fw={700} size="sm" c="emerald.7">
                                                            {formatCurrency(product.price)}
                                                        </Text>
                                                        <Text size="xs" c="dimmed">
                                                            R$ {unitPrice.toFixed(4).replace('.', ',')} / {unit}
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
                                                                Histórico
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
                            </Table.ScrollContainer>
                        </Box>
                        ) : (
                        /* Cards (Desktop e Mobile) */
                        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
                            {filteredProducts.map((product) => {
                                const unit = product.unit || 'g';
                                const unitPrice = product.packageQuantity > 0
                                    ? product.price / product.packageQuantity
                                    : 0;

                                return (
                                    <Card key={product.id} withBorder radius="md" p="sm">
                                        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                                            <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
                                                {selectionMode && (
                                                    <Checkbox
                                                        size="sm"
                                                        aria-label={`Selecionar ${product.name}`}
                                                        checked={selectedProductIds.includes(product.id)}
                                                        onChange={() => toggleSelectProduct(product.id)}
                                                    />
                                                )}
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
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    <Package size={16} />
                                                </Box>
                                                <Box style={{ minWidth: 0 }}>
                                                    <Text fw={700} size="sm" truncate>{product.name}</Text>
                                                    <Group gap={6} mt={2}>
                                                        <Badge variant="light" color="gray" size="xs" radius="sm">
                                                            {product.packageQuantity} {unit}
                                                        </Badge>
                                                        {unit === 'un' && (product.unitWeightGrams || 0) > 0 && (
                                                            <Badge variant="light" color="emerald" size="xs" radius="sm">
                                                                ~{product.unitWeightGrams}g/un
                                                            </Badge>
                                                        )}
                                                        {product.supplier && (
                                                            <Text size="xs" c="dimmed" truncate>
                                                                {product.supplier}
                                                            </Text>
                                                        )}
                                                    </Group>
                                                </Box>
                                            </Group>
                                            <Box style={{ textAlign: 'right', flexShrink: 0 }}>
                                                <Text fw={700} size="sm" c="emerald.7">
                                                    {formatCurrency(product.price)}
                                                </Text>
                                                <Text size="xs" c="dimmed">
                                                    R$ {unitPrice.toFixed(4).replace('.', ',')}/{unit}
                                                </Text>
                                            </Box>
                                        </Group>

                                        <Divider my="xs" />

                                        <Group justify="space-between" gap="xs">
                                            <Button
                                                variant="light"
                                                color="emerald"
                                                size="xs"
                                                leftSection={<History size={14} />}
                                                onClick={() => openDetailsDrawer(product)}
                                                style={{ flex: 1 }}
                                            >
                                                Histórico / Compra
                                            </Button>
                                            <ActionIcon
                                                variant="light"
                                                color="blue"
                                                size="lg"
                                                aria-label="Editar"
                                                onClick={() => openEditModal(product)}
                                            >
                                                <Pencil size={16} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="light"
                                                color="red"
                                                size="lg"
                                                aria-label="Deletar"
                                                onClick={() => setDeleteProductId(product.id)}
                                            >
                                                <Trash2 size={16} />
                                            </ActionIcon>
                                        </Group>
                                    </Card>
                                );
                            })}
                        </SimpleGrid>
                        )}
                    </>
                )}
            </Card>

            {/* Modal Adicionar / Editar Ingrediente */}
            <Modal
                opened={modalOpened}
                onClose={handleRequestCloseModal}
                title={editingProduct ? 'Editar Ingrediente' : 'Novo Ingrediente'}
                centered
                closeOnClickOutside={false}
                closeOnEscape={false}
                withCloseButton={false}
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
                        <SimpleGrid cols={{ base: 1, sm: 2 }}>
                            <NumberInput
                                label="Qtd. Embalagem"
                                placeholder="Ex: 1000"
                                min={1}
                                max={1000000}
                                required
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                onPaste={handleDecimalPaste}
                                inputMode="decimal"
                                value={form.packageQuantity}
                                onChange={(val) => setForm({ ...form, packageQuantity: val })}
                            />
                            <Box visibleFrom="sm">
                                <Select
                                    label="Unidade"
                                    data={UNIT_OPTIONS}
                                    value={form.unit}
                                    onChange={(val) => setForm({ ...form, unit: val || 'g' })}
                                    comboboxProps={{ zIndex: 400 }}
                                />
                            </Box>
                            <Box hiddenFrom="sm">
                                <Text component="label" size="sm" fw={500} display="block" mb={4}>
                                    Unidade
                                </Text>
                                <Button
                                    type="button"
                                    variant="default"
                                    fullWidth
                                    justify="space-between"
                                    rightSection={<ChevronDown size={16} />}
                                    onClick={() => setUnitModalOpened(true)}
                                    styles={{
                                        root: { fontWeight: 400, height: 36 },
                                    }}
                                >
                                    {UNIT_OPTIONS.find((u) => u.value === form.unit)?.label || form.unit}
                                </Button>
                            </Box>
                        </SimpleGrid>
                        {form.unit === 'un' && (
                            <NumberInput
                                label="Peso aproximado por unidade (g) — opcional"
                                description="Usado no cálculo de Peso Aproximado e Preço por Kg (ex.: 55 g para ovo; deixe vazio para caixas/embalagens)."
                                placeholder="Ex: 55"
                                min={0}
                                max={1000000}
                                decimalScale={2}
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                onPaste={handleDecimalPaste}
                                inputMode="decimal"
                                value={form.unitWeightGrams}
                                onChange={(val) => setForm({ ...form, unitWeightGrams: val })}
                            />
                        )}
                        <TextInput
                            label="Estabelecimento (Fornecedor)"
                            placeholder="Ex: Atacadão"
                            value={form.supplier}
                            onChange={(e) => setForm({ ...form, supplier: e.currentTarget.value })}
                        />
                        <NumberInput
                            label="Preço Pago (R$)"
                            placeholder="0,00"
                            decimalScale={2}
                            decimalSeparator=","
                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                            onPaste={handleDecimalPaste}
                            inputMode="decimal"
                            min={0.01}
                            max={10000000}
                            required
                            value={form.price}
                            onChange={(val) => setForm({ ...form, price: val })}
                        />
                        <Group justify="flex-end" mt="md">
                            <Button variant="default" onClick={handleRequestCloseModal} disabled={saving}>
                                Cancelar
                            </Button>
                            <Button type="submit" loading={saving}>
                                Salvar
                            </Button>
                        </Group>
                    </Stack>
                </form>
            </Modal>

            <ConfirmModal
                opened={confirmDiscardOpen}
                onClose={() => setConfirmDiscardOpen(false)}
                onConfirm={() => {
                    setConfirmDiscardOpen(false);
                    setModalOpened(false);
                }}
                title="Descartar alterações?"
                message="Você tem alterações não salvas neste ingrediente. Se fechar agora, os dados preenchidos serão perdidos."
                confirmLabel="Descartar"
            />

            {/* Modal Selecionar Unidade (Mobile) */}
            <Modal
                opened={unitModalOpened}
                onClose={() => setUnitModalOpened(false)}
                title="Selecionar Unidade"
                centered
                size="sm"
            >
                <Stack gap="xs">
                    {UNIT_OPTIONS.map((opt) => {
                        const isCurrent = form.unit === opt.value;
                        return (
                            <Button
                                key={opt.value}
                                type="button"
                                variant={isCurrent ? 'filled' : 'light'}
                                color={isCurrent ? 'emerald' : 'gray'}
                                size="md"
                                fullWidth
                                justify="space-between"
                                rightSection={isCurrent ? <Check size={16} /> : <span />}
                                onClick={() => {
                                    setForm((prev) => ({ ...prev, unit: opt.value }));
                                    setUnitModalOpened(false);
                                }}
                            >
                                {opt.label}
                            </Button>
                        );
                    })}
                    <Button
                        type="button"
                        variant="default"
                        size="xs"
                        mt="xs"
                        onClick={() => setUnitModalOpened(false)}
                    >
                        Cancelar
                    </Button>
                </Stack>
            </Modal>

            {/* Drawer Detalhes e Histórico do Ingrediente */}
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
                                Embalagem: {selectedProduct.packageQuantity} {selectedProduct.unit || 'g'} • Atual: {formatCurrency(selectedProduct.price)}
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
                            <Card withBorder radius="md" p="sm" style={{ height: 170 }}>
                                {loadingHistory ? (
                                    <Stack align="center" justify="center" h="100%">
                                        <Loader size="sm" color="emerald" />
                                    </Stack>
                                ) : chartData.length === 0 ? (
                                    <Stack align="center" justify="center" h="100%">
                                        <Text size="xs" c="dimmed">Sem registros de preço ainda.</Text>
                                    </Stack>
                                ) : (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={chartData}>
                                            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                            <YAxis tick={{ fontSize: 11 }} width={45} />
                                            <Tooltip
                                                formatter={(value) => [formatCurrency(Number(value)), 'Preço']}
                                            />
                                            <Line type="monotone" dataKey="price" stroke="#059669" strokeWidth={2} dot />
                                        </LineChart>
                                    </ResponsiveContainer>
                                )}
                            </Card>
                        </Box>

                        <Card withBorder radius="md" p="md">
                            <Text fw={600} size="sm" mb="sm">Registrar Nova Compra</Text>
                            <form onSubmit={handleAddPurchase}>
                                <Stack gap="sm">
                                    <TextInput
                                        label="Estabelecimento / Fornecedor"
                                        placeholder="Ex: Atacadão..."
                                        value={newPurchase.supplier}
                                        onChange={(e) => setNewPurchase({ ...newPurchase, supplier: e.currentTarget.value })}
                                    />
                                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
                                        <TextInput
                                            label="Data da Compra"
                                            type="date"
                                            required
                                            value={newPurchase.date}
                                            onChange={(e) => setNewPurchase({ ...newPurchase, date: e.currentTarget.value })}
                                        />
                                        <NumberInput
                                            label="Preço Pago (R$)"
                                            placeholder="0,00"
                                            decimalScale={2}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            onPaste={handleDecimalPaste}
                                            inputMode="decimal"
                                            min={0.01}
                                            max={10000000}
                                            required
                                            value={newPurchase.price}
                                            onChange={(val) => setNewPurchase({ ...newPurchase, price: val })}
                                        />
                                    </SimpleGrid>
                                    <Button type="submit" fullWidth loading={updatingPrice}>
                                        Registrar Compra / Atualizar Preço
                                    </Button>
                                </Stack>
                            </form>
                        </Card>

                        <Box>
                            <Group gap={6} mb="xs">
                                <History size={15} color="#059669" />
                                <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                                    Histórico de Compras ({reversedHistory.length})
                                </Text>
                            </Group>
                            {loadingHistory ? (
                                <Group justify="center" py="md">
                                    <Loader size="xs" color="emerald" />
                                </Group>
                            ) : reversedHistory.length === 0 ? (
                                <Text size="xs" c="dimmed">Nenhuma compra registrada no histórico.</Text>
                            ) : (
                                <Stack gap="xs">
                                    {reversedHistory.map((item) => (
                                        <Card key={item.id} withBorder radius="md" p="sm">
                                            <Group justify="space-between">
                                                <Box>
                                                    <Text fw={700} size="sm">{formatCurrency(item.price)}</Text>
                                                    <Text size="xs" c="dimmed">{item.supplier || 'Fornecedor padrão'}</Text>
                                                </Box>
                                                <Text size="xs" c="dimmed">
                                                    {new Date(item.purchaseDate).toLocaleDateString('pt-BR')}
                                                </Text>
                                            </Group>
                                        </Card>
                                    ))}
                                </Stack>
                            )}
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
            <ConfirmModal
                opened={bulkDeleteConfirmOpen}
                onClose={() => setBulkDeleteConfirmOpen(false)}
                onConfirm={handleBulkDeleteProducts}
                title={`Excluir ${selectedProductIds.length} ingrediente(s)`}
                message="Tem certeza que deseja excluir os ingredientes selecionados? Itens que estiverem vinculados a alguma receita serão mantidos automaticamente e listados ao final."
                confirmLabel="Excluir selecionados"
                loading={bulkDeleting}
            />
        </Stack>
    );
}

export default Products;
