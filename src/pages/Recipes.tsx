import { useState, useEffect, useMemo } from 'react';
import {
    Button, Card, SimpleGrid, Group, Stack, Text, Title, Box, Badge,
    Modal, TextInput, NumberInput, Textarea, Grid, Divider, Select, Table,
    ActionIcon, FileInput, Image, Loader, Alert, SegmentedControl, Tooltip
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    Plus, ChevronLeft, Save, Trash2, Upload, Pencil, Copy, Search,
    AlertTriangle, RefreshCw, X
} from 'lucide-react';
import { api, type Product, type Recipe, type GlobalSettings } from '../services/api';
import { ConfirmModal } from '../components/ConfirmModal';
import { formatCurrency } from '../utils/format';

interface SelectedIngredient {
    productId: number;
    quantity: number;
}

function Recipes() {
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [settings, setSettings] = useState<GlobalSettings>({
        companyProfitPercentage: 15,
        salaryProfitPercentage: 15,
        autoRecalculateRecipeCost: false,
    });
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [updatingAutoRecalc, setUpdatingAutoRecalc] = useState(false);

    // Catalog filters
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState<string>('name');

    // View mode: catalog | form (create or edit)
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRecipeId, setEditingRecipeId] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

    // Detail modal & delete confirm
    const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
    const [deleteRecipeId, setDeleteRecipeId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Recipe form state
    const [name, setName] = useState('');
    const [finalWeight, setFinalWeight] = useState(0);
    const [fixedCostsPct, setFixedCostsPct] = useState(10);
    const [variableCostsPct, setVariableCostsPct] = useState(5);
    const [cardFeePct, setCardFeePct] = useState(2);
    const [platformFeePct, setPlatformFeePct] = useState(12);
    const [finalPriceInput, setFinalPriceInput] = useState(0);
    const [description, setDescription] = useState('');
    const [imageUrl, setImageUrl] = useState<string>('');
    const [imageStatus, setImageStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
    const [imageError, setImageError] = useState('');
    const [selectedIngredients, setSelectedIngredients] = useState<SelectedIngredient[]>([]);
    const [addingProductId, setAddingProductId] = useState<string | null>(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const [recipesRes, productsRes, settingsRes] = await Promise.all([
                api.getRecipes(),
                api.getProducts(),
                api.getSettings(),
            ]);
            if (recipesRes.isSuccess && recipesRes.data) setRecipes(recipesRes.data);
            if (productsRes.isSuccess && productsRes.data) setProducts(productsRes.data);
            if (settingsRes.isSuccess && settingsRes.data) {
                setSettings({
                    id: settingsRes.data.id,
                    companyProfitPercentage: settingsRes.data.companyProfitPercentage,
                    salaryProfitPercentage: settingsRes.data.salaryProfitPercentage,
                    autoRecalculateRecipeCost: settingsRes.data.autoRecalculateRecipeCost ?? false,
                });
            }
        } catch (error) {
            console.error('Error loading recipes:', error);
            setLoadError('Não foi possível carregar as receitas. Verifique a conexão com o servidor.');
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setEditingRecipeId(null);
        setName('');
        setFinalWeight(0);
        setFixedCostsPct(10);
        setVariableCostsPct(5);
        setCardFeePct(2);
        setPlatformFeePct(12);
        setFinalPriceInput(0);
        setDescription('');
        setImageUrl('');
        setImageStatus('idle');
        setImageError('');
        setSelectedIngredients([]);
        setAddingProductId(null);
        setIsDirty(false);
    };

    const openCreateForm = () => {
        resetForm();
        setIsFormOpen(true);
    };

    const openEditForm = (recipe: Recipe) => {
        setEditingRecipeId(recipe.id);
        setName(recipe.name || '');
        setFinalWeight(recipe.finalWeight || 0);
        setFixedCostsPct(recipe.fixedCostsPercentage ?? 10);
        setVariableCostsPct(recipe.variableCostsPercentage ?? 5);
        setCardFeePct(recipe.cardFeePercentage ?? 2);
        setPlatformFeePct(recipe.platformFeePercentage ?? 12);
        setFinalPriceInput(recipe.finalPrice || 0);
        setDescription(recipe.description || '');
        setImageUrl(recipe.imageUrl || '');
        setImageStatus(recipe.imageUrl ? 'success' : 'idle');
        setImageError('');
        setSelectedIngredients(
            (recipe.ingredients || []).map((i) => ({
                productId: i.productId,
                quantity: i.quantity,
            }))
        );
        setAddingProductId(null);
        setIsDirty(false);
        setSelectedRecipe(null);
        setIsFormOpen(true);
    };

    const openDuplicateForm = (recipe: Recipe) => {
        setEditingRecipeId(null);
        setName(`${recipe.name} (Cópia)`);
        setFinalWeight(recipe.finalWeight || 0);
        setFixedCostsPct(recipe.fixedCostsPercentage ?? 10);
        setVariableCostsPct(recipe.variableCostsPercentage ?? 5);
        setCardFeePct(recipe.cardFeePercentage ?? 2);
        setPlatformFeePct(recipe.platformFeePercentage ?? 12);
        setFinalPriceInput(recipe.finalPrice || 0);
        setDescription(recipe.description || '');
        setImageUrl(recipe.imageUrl || '');
        setImageStatus(recipe.imageUrl ? 'success' : 'idle');
        setImageError('');
        setSelectedIngredients(
            (recipe.ingredients || []).map((i) => ({
                productId: i.productId,
                quantity: i.quantity,
            }))
        );
        setAddingProductId(null);
        setIsDirty(true);
        setSelectedRecipe(null);
        setIsFormOpen(true);
    };

    const handleRequestCloseForm = () => {
        if (isDirty) {
            setConfirmDiscardOpen(true);
        } else {
            setIsFormOpen(false);
            resetForm();
        }
    };

    const handleToggleAutoRecalc = async (value: string) => {
        const autoRecalc = value === 'auto';
        setUpdatingAutoRecalc(true);
        try {
            await api.updateSettings({
                companyProfitPercentage: settings.companyProfitPercentage,
                salaryProfitPercentage: settings.salaryProfitPercentage,
                autoRecalculateRecipeCost: autoRecalc,
            });
            setSettings((prev) => ({ ...prev, autoRecalculateRecipeCost: autoRecalc }));
            notifications.show({
                title: 'Preferência atualizada',
                message: autoRecalc
                    ? 'Custos das receitas serão recalculados automaticamente quando um ingrediente mudar de preço.'
                    : 'Custos das receitas permanecerão congelados com aviso quando um ingrediente mudar de preço.',
                color: 'emerald',
            });
            await loadData();
        } catch (error) {
            console.error('Error updating auto-recalculate setting:', error);
            notifications.show({
                title: 'Erro',
                message: 'Não foi possível atualizar a preferência.',
                color: 'red',
            });
        } finally {
            setUpdatingAutoRecalc(false);
        }
    };

    // Pricing calculations (Margin over Selling Price + GlobalSettings)
    const baseCost = selectedIngredients.reduce((acc, ing) => {
        const prod = products.find((p) => p.id === ing.productId);
        if (!prod || prod.packageQuantity <= 0) return acc;
        return acc + (prod.price / prod.packageQuantity) * ing.quantity;
    }, 0);

    const internalTaxesPct = fixedCostsPct + variableCostsPct;
    const taxesAmount = baseCost * (internalTaxesPct / 100);
    const costWithTaxes = baseCost + taxesAmount;

    const companyProfitPct = settings.companyProfitPercentage;
    const salaryProfitPct = settings.salaryProfitPercentage;
    const totalProfitPct = companyProfitPct + salaryProfitPct;

    const directDenominator = 1 - (totalProfitPct + cardFeePct) / 100;
    const platformDenominator = 1 - (totalProfitPct + cardFeePct + platformFeePct) / 100;

    const directInvalid = directDenominator <= 0;
    const platformInvalid = platformDenominator <= 0;

    const suggestedDirectPrice = !directInvalid ? costWithTaxes / directDenominator : 0;
    const suggestedPlatformPrice = !platformInvalid ? costWithTaxes / platformDenominator : 0;

    const activeFinalPrice = finalPriceInput > 0 ? finalPriceInput : suggestedDirectPrice;
    const cardFeeAmount = activeFinalPrice * (cardFeePct / 100);
    const netProfitOnFinal = Math.max(0, activeFinalPrice - costWithTaxes - cardFeeAmount);
    const companyShareRatio = totalProfitPct > 0 ? companyProfitPct / totalProfitPct : 0.5;
    const companyProfit = netProfitOnFinal * companyShareRatio;
    const salaryProfit = Math.max(0, netProfitOnFinal - companyProfit);
    const pricePerKg = finalWeight > 0 ? (activeFinalPrice / finalWeight) * 1000 : 0;

    const handleImageUpload = async (file: File | null) => {
        if (!file) {
            setImageUrl('');
            setImageStatus('idle');
            setImageError('');
            setIsDirty(true);
            return;
        }
        setImageStatus('uploading');
        setImageError('');
        try {
            const res = await api.uploadRecipeImage(file);
            if (res.isSuccess && res.data) {
                setImageUrl(res.data);
                setImageStatus('success');
                setIsDirty(true);
            } else {
                setImageStatus('error');
                setImageError(res.message || 'Erro ao enviar imagem.');
            }
        } catch (error) {
            console.error('Error uploading image:', error);
            setImageStatus('error');
            setImageError(error instanceof Error ? error.message : 'Erro ao enviar imagem.');
        }
    };

    const handleAddIngredient = (productIdStr: string | null) => {
        if (!productIdStr) return;
        const pid = Number(productIdStr);
        if (selectedIngredients.some((i) => i.productId === pid)) return;
        setSelectedIngredients([...selectedIngredients, { productId: pid, quantity: 100 }]);
        setAddingProductId(null);
        setIsDirty(true);
    };

    const handleSaveRecipe = async () => {
        if (!name.trim()) {
            notifications.show({
                title: 'Atenção',
                message: 'Informe o nome da receita.',
                color: 'yellow',
            });
            return;
        }
        setSaving(true);
        const payload = {
            name: name.trim(),
            cost: Number(baseCost.toFixed(2)),
            finalWeight: Number(finalWeight),
            description: description.trim() || undefined,
            fixedCostsPercentage: Number(fixedCostsPct),
            variableCostsPercentage: Number(variableCostsPct),
            cardFeePercentage: Number(cardFeePct),
            platformFeePercentage: Number(platformFeePct),
            suggestedPrice: Number(suggestedDirectPrice.toFixed(2)),
            suggestedPlatformPrice: Number(suggestedPlatformPrice.toFixed(2)),
            finalPrice: Number(activeFinalPrice.toFixed(2)),
            imageUrl: imageUrl || undefined,
            ingredients: selectedIngredients,
        };

        try {
            if (editingRecipeId) {
                await api.updateRecipe(editingRecipeId, payload);
                notifications.show({
                    title: 'Sucesso',
                    message: 'Receita atualizada com sucesso!',
                    color: 'emerald',
                });
            } else {
                await api.createRecipe(payload);
                notifications.show({
                    title: 'Sucesso',
                    message: 'Receita salva com sucesso!',
                    color: 'emerald',
                });
            }
            resetForm();
            setIsFormOpen(false);
            await loadData();
        } catch (error) {
            console.error('Error saving recipe:', error);
            notifications.show({
                title: 'Erro',
                message: error instanceof Error ? error.message : 'Erro ao salvar receita.',
                color: 'red',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteRecipe = async () => {
        if (!deleteRecipeId) return;
        setDeleting(true);
        try {
            await api.deleteRecipe(deleteRecipeId);
            setDeleteRecipeId(null);
            setSelectedRecipe(null);
            notifications.show({ title: 'Sucesso', message: 'Receita excluída com sucesso.', color: 'emerald' });
            await loadData();
        } catch (error) {
            console.error('Error deleting recipe:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao excluir receita.', color: 'red' });
        } finally {
            setDeleting(false);
        }
    };

    const filteredRecipes = useMemo(() => {
        const query = search.trim().toLowerCase();
        const list = recipes.filter((r) =>
            !query || r.name.toLowerCase().includes(query)
        );

        return [...list].sort((a, b) => {
            const priceA = a.finalPrice || a.suggestedPrice || a.cost || 0;
            const priceB = b.finalPrice || b.suggestedPrice || b.cost || 0;
            const marginA = priceA > 0 ? ((priceA - (a.cost || 0)) / priceA) * 100 : 0;
            const marginB = priceB > 0 ? ((priceB - (b.cost || 0)) / priceB) * 100 : 0;

            if (sortBy === 'price_desc') return priceB - priceA;
            if (sortBy === 'price_asc') return priceA - priceB;
            if (sortBy === 'margin_desc') return marginB - marginA;
            return a.name.localeCompare(b.name, 'pt-BR');
        });
    }, [recipes, search, sortBy]);

    if (loading) {
        return (
            <Stack align="center" justify="center" py="xl" gap="xs">
                <Loader color="emerald" size="md" />
                <Text size="sm" c="dimmed">Carregando receitas...</Text>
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
            <Stack gap="lg">
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                    <Group gap="sm" wrap="wrap">
                        <Button
                            variant="subtle"
                            color="gray"
                            leftSection={<ChevronLeft size={16} />}
                            onClick={handleRequestCloseForm}
                        >
                            Voltar
                        </Button>
                        <Text fw={700} size="lg">
                            {editingRecipeId ? `Editar Ficha Técnica #${editingRecipeId}` : 'Nova Ficha Técnica'}
                        </Text>
                    </Group>
                    <Group gap="xs" wrap="wrap">
                        <Button variant="default" onClick={handleRequestCloseForm} disabled={saving}>
                            Cancelar
                        </Button>
                        <Button
                            leftSection={<Save size={16} />}
                            onClick={handleSaveRecipe}
                            loading={saving}
                            disabled={imageStatus === 'uploading'}
                        >
                            {editingRecipeId ? 'Salvar Alterações' : 'Salvar Receita'}
                        </Button>
                    </Group>
                </Group>

                <Grid>
                    <Grid.Col span={{ base: 12, md: 8 }}>
                        <Stack gap="md">
                            <Card withBorder radius="md" p="lg">
                                <Text fw={700} size="sm" mb="md">1. Definição & Custos Específicos</Text>
                                <Stack gap="sm">
                                    <TextInput
                                        label="Nome da Receita"
                                        placeholder="Ex: Bolo de Cenoura"
                                        required
                                        value={name}
                                        onChange={(e) => {
                                            setName(e.currentTarget.value);
                                            setIsDirty(true);
                                        }}
                                    />
                                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
                                        <NumberInput
                                            label="Peso Final (g)"
                                            min={0}
                                            value={finalWeight}
                                            onChange={(val) => {
                                                setFinalWeight(Number(val) || 0);
                                                setIsDirty(true);
                                            }}
                                        />
                                        <FileInput
                                            label="Imagem da Receita"
                                            placeholder={imageUrl ? 'Trocar imagem...' : 'Selecionar imagem...'}
                                            accept="image/png,image/jpeg,image/webp"
                                            leftSection={<Upload size={15} />}
                                            clearable
                                            onChange={handleImageUpload}
                                        />
                                    </SimpleGrid>
                                    {imageStatus === 'uploading' && (
                                        <Group gap="xs">
                                            <Loader size="xs" />
                                            <Text size="xs" c="dimmed">Enviando imagem...</Text>
                                        </Group>
                                    )}
                                    {imageStatus === 'error' && (
                                        <Text size="xs" c="red" fw={500}>{imageError}</Text>
                                    )}
                                    {imageUrl && imageStatus !== 'uploading' && (
                                        <Stack gap="xs">
                                            <Group gap="xs">
                                                <Badge color="emerald" variant="light" w="fit-content">
                                                    Imagem vinculada
                                                </Badge>
                                                <Button
                                                    variant="subtle"
                                                    color="red"
                                                    size="compact-xs"
                                                    leftSection={<X size={12} />}
                                                    onClick={() => {
                                                        setImageUrl('');
                                                        setImageStatus('idle');
                                                        setIsDirty(true);
                                                    }}
                                                >
                                                    Remover imagem
                                                </Button>
                                            </Group>
                                            <Image
                                                src={imageUrl}
                                                alt="Preview da receita"
                                                h={140}
                                                w={220}
                                                radius="md"
                                                fit="cover"
                                            />
                                        </Stack>
                                    )}
                                    <Divider my="xs" />
                                    <Text fw={600} size="xs" c="dimmed">% Taxas & Impostos da Receita</Text>
                                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
                                        <NumberInput
                                            label="Custos Fixos/Impostos (%)"
                                            min={0}
                                            max={100}
                                            value={fixedCostsPct}
                                            onChange={(val) => {
                                                setFixedCostsPct(Number(val) || 0);
                                                setIsDirty(true);
                                            }}
                                        />
                                        <NumberInput
                                            label="Custos Variáveis (%)"
                                            min={0}
                                            max={100}
                                            value={variableCostsPct}
                                            onChange={(val) => {
                                                setVariableCostsPct(Number(val) || 0);
                                                setIsDirty(true);
                                            }}
                                        />
                                        <NumberInput
                                            label="Taxa Cartão Prevista (%)"
                                            min={0}
                                            max={100}
                                            value={cardFeePct}
                                            onChange={(val) => {
                                                setCardFeePct(Number(val) || 0);
                                                setIsDirty(true);
                                            }}
                                        />
                                        <NumberInput
                                            label="Taxa Plataforma / iFood (%)"
                                            min={0}
                                            max={100}
                                            value={platformFeePct}
                                            onChange={(val) => {
                                                setPlatformFeePct(Number(val) || 0);
                                                setIsDirty(true);
                                            }}
                                        />
                                    </SimpleGrid>
                                </Stack>
                            </Card>

                            <Card withBorder radius="md" p="lg">
                                <Group justify="space-between" mb="md" wrap="wrap" gap="sm">
                                    <Text fw={700} size="sm">2. Ingredientes (Custo)</Text>
                                    <Select
                                        placeholder="+ Buscar e adicionar ingrediente..."
                                        size="xs"
                                        w={{ base: '100%', sm: 260 }}
                                        searchable
                                        nothingFoundMessage="Nenhum ingrediente encontrado"
                                        data={products
                                            .filter((p) => !selectedIngredients.some((i) => i.productId === p.id))
                                            .map((p) => ({
                                                value: String(p.id),
                                                label: `${p.name} (${p.packageQuantity}${p.unit || 'g'})`,
                                            }))}
                                        value={addingProductId}
                                        onChange={handleAddIngredient}
                                    />
                                </Group>

                                {selectedIngredients.length === 0 ? (
                                    <Text size="xs" c="dimmed" ta="center" py="md">
                                        Adicione ingredientes para calcular o custo base desta receita.
                                    </Text>
                                ) : (
                                    <Table.ScrollContainer minWidth={380}>
                                        <Table verticalSpacing="xs">
                                            <Table.Thead>
                                                <Table.Tr>
                                                    <Table.Th>Item</Table.Th>
                                                    <Table.Th>Quantidade</Table.Th>
                                                    <Table.Th>Custo</Table.Th>
                                                    <Table.Th />
                                                </Table.Tr>
                                            </Table.Thead>
                                            <Table.Tbody>
                                                {selectedIngredients.map((ing) => {
                                                    const prod = products.find((p) => p.id === ing.productId);
                                                    const unit = prod?.unit || 'g';
                                                    const cost = prod && prod.packageQuantity > 0
                                                        ? (prod.price / prod.packageQuantity) * ing.quantity
                                                        : 0;
                                                    return (
                                                        <Table.Tr key={ing.productId}>
                                                            <Table.Td>{prod?.name || `Ingrediente #${ing.productId}`}</Table.Td>
                                                            <Table.Td>
                                                                <Group gap={6} wrap="nowrap">
                                                                    <NumberInput
                                                                        size="xs"
                                                                        w={90}
                                                                        min={0.01}
                                                                        value={ing.quantity}
                                                                        onChange={(val) => {
                                                                            setSelectedIngredients((prev) =>
                                                                                prev.map((i) =>
                                                                                    i.productId === ing.productId
                                                                                        ? { ...i, quantity: Number(val) || 0 }
                                                                                        : i
                                                                                )
                                                                            );
                                                                            setIsDirty(true);
                                                                        }}
                                                                    />
                                                                    <Text size="xs" c="dimmed">{unit}</Text>
                                                                </Group>
                                                            </Table.Td>
                                                            <Table.Td>{formatCurrency(cost)}</Table.Td>
                                                            <Table.Td>
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    color="red"
                                                                    aria-label="Remover ingrediente"
                                                                    onClick={() => {
                                                                        setSelectedIngredients((prev) =>
                                                                            prev.filter((i) => i.productId !== ing.productId)
                                                                        );
                                                                        setIsDirty(true);
                                                                    }}
                                                                >
                                                                    <Trash2 size={14} />
                                                                </ActionIcon>
                                                            </Table.Td>
                                                        </Table.Tr>
                                                    );
                                                })}
                                            </Table.Tbody>
                                        </Table>
                                    </Table.ScrollContainer>
                                )}
                                <Group justify="flex-end" mt="md">
                                    <Text size="xs" fw={700} c="dimmed">CUSTO BASE TOTAL:</Text>
                                    <Text size="sm" fw={700} c="emerald.7">{formatCurrency(baseCost)}</Text>
                                </Group>
                            </Card>

                            <Card withBorder radius="md" p="lg">
                                <Text fw={700} size="sm" mb="sm">3. Descrição (Opcional)</Text>
                                <Textarea
                                    placeholder="Observações, modo de preparo resumido ou descrição para o cardápio..."
                                    minRows={3}
                                    value={description}
                                    onChange={(e) => {
                                        setDescription(e.currentTarget.value);
                                        setIsDirty(true);
                                    }}
                                />
                            </Card>
                        </Stack>
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, md: 4 }}>
                        <Stack gap="md">
                            <Card withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
                                <Box bg="#0f172a" c="white" p="md">
                                    <Text fw={700} size="sm">Precificação (Margem sobre Venda)</Text>
                                </Box>
                                <Stack gap="sm" p="md">
                                    <Text size="xs" fw={700} c="dimmed">1. COMPOSIÇÃO DE CUSTO</Text>
                                    <Group justify="space-between">
                                        <Text size="xs">Custo Insumos (Base)</Text>
                                        <Text size="xs" fw={600}>{formatCurrency(baseCost)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="xs">Impostos/Custos (+{internalTaxesPct}%)</Text>
                                        <Text size="xs" c="red.6">+ {formatCurrency(taxesAmount)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="sm" fw={700}>Custo Com Impostos</Text>
                                        <Text size="sm" fw={700}>{formatCurrency(costWithTaxes)}</Text>
                                    </Group>

                                    <Divider my={4} />
                                    <Text size="xs" fw={700} c="dimmed">
                                        2. PREÇOS SUGERIDOS (LUCRO {totalProfitPct}%)
                                    </Text>

                                    {(directInvalid || platformInvalid) && (
                                        <Alert color="yellow" p="xs" icon={<AlertTriangle size={14} />}>
                                            <Text size="xs">
                                                A soma de lucro ({totalProfitPct}%) + taxas atingiu ou superou 100%. Ajuste os percentuais.
                                            </Text>
                                        </Alert>
                                    )}

                                    <Box className="info-box-green">
                                        <Group justify="space-between" mb={4}>
                                            <Box>
                                                <Text size="xs" fw={600}>Venda Direta (Cartão {cardFeePct}%)</Text>
                                                <Text size="sm" fw={700}>
                                                    {directInvalid ? '—' : formatCurrency(suggestedDirectPrice)}
                                                </Text>
                                            </Box>
                                            {!directInvalid && suggestedDirectPrice > 0 && (
                                                <Button
                                                    size="compact-xs"
                                                    variant="white"
                                                    color="emerald"
                                                    onClick={() => {
                                                        setFinalPriceInput(Number(suggestedDirectPrice.toFixed(2)));
                                                        setIsDirty(true);
                                                    }}
                                                >
                                                    Usar
                                                </Button>
                                            )}
                                        </Group>
                                        <Divider my={6} color="emerald.2" />
                                        <Group justify="space-between" mb={8}>
                                            <Box>
                                                <Text size="xs" fw={600}>
                                                    Plataforma / iFood (+{platformFeePct}%)
                                                </Text>
                                                <Text size="sm" fw={700}>
                                                    {platformInvalid ? '—' : formatCurrency(suggestedPlatformPrice)}
                                                </Text>
                                            </Box>
                                            {!platformInvalid && suggestedPlatformPrice > 0 && (
                                                <Button
                                                    size="compact-xs"
                                                    variant="white"
                                                    color="emerald"
                                                    onClick={() => {
                                                        setFinalPriceInput(Number(suggestedPlatformPrice.toFixed(2)));
                                                        setIsDirty(true);
                                                    }}
                                                >
                                                    Usar
                                                </Button>
                                            )}
                                        </Group>

                                        <NumberInput
                                            label="PREÇO FINAL (R$)"
                                            decimalScale={2}
                                            fixedDecimalScale
                                            min={0}
                                            value={finalPriceInput}
                                            onChange={(val) => {
                                                setFinalPriceInput(Number(val) || 0);
                                                setIsDirty(true);
                                            }}
                                        />
                                    </Box>

                                    <Divider my={4} />
                                    <Text size="xs" fw={700} c="dimmed">3. DISTRIBUIÇÃO DO LUCRO (VENDA DIRETA)</Text>
                                    <Group justify="space-between">
                                        <Text size="xs">Lucro Empresa ({companyProfitPct}%)</Text>
                                        <Text size="xs" fw={600} c="blue.6">{formatCurrency(companyProfit)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="xs">Lucro Salário ({salaryProfitPct}%)</Text>
                                        <Text size="xs" fw={600} c="emerald.7">{formatCurrency(salaryProfit)}</Text>
                                    </Group>
                                </Stack>
                            </Card>

                            <Box className="card-dark">
                                <Text size="xs" fw={700} c="gray.4" mb="xs">INDICADORES</Text>
                                <Group justify="space-between">
                                    <Box>
                                        <Text size="xs" c="gray.4">Preço por Kg</Text>
                                        <Text fw={700} size="lg" c="emerald.4">{formatCurrency(pricePerKg)}</Text>
                                    </Box>
                                    <Box>
                                        <Text size="xs" c="gray.4">Peso Total</Text>
                                        <Text fw={700} size="lg">{finalWeight} g</Text>
                                    </Box>
                                </Group>
                            </Box>
                        </Stack>
                    </Grid.Col>
                </Grid>

                <ConfirmModal
                    opened={confirmDiscardOpen}
                    onClose={() => setConfirmDiscardOpen(false)}
                    onConfirm={() => {
                        setConfirmDiscardOpen(false);
                        setIsFormOpen(false);
                        resetForm();
                    }}
                    title="Descartar alterações?"
                    message="Você tem alterações não salvas nesta receita. Deseja sair sem salvar?"
                    confirmLabel="Descartar"
                />
            </Stack>
        );
    }

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center" wrap="wrap" gap="md">
                <Box>
                    <Title order={2}>Catálogo de Receitas</Title>
                    <Text size="sm" c="dimmed">Gerencie suas fichas técnicas e precificação.</Text>
                </Box>
                <Button leftSection={<Plus size={16} />} onClick={openCreateForm}>
                    Nova Receita
                </Button>
            </Group>

            {/* Barra de filtros + preferência de recálculo de custo */}
            <Card withBorder radius="md" p="md">
                <Stack gap="sm">
                    <Group gap="sm" wrap="wrap">
                        <TextInput
                            placeholder="Buscar receita por nome..."
                            leftSection={<Search size={16} />}
                            value={search}
                            onChange={(e) => setSearch(e.currentTarget.value)}
                            w={{ base: '100%', sm: 'auto' }}
                            style={{ flex: 1, minWidth: 180 }}
                        />
                        <Select
                            w={{ base: '100%', sm: 190 }}
                            value={sortBy}
                            onChange={(val) => setSortBy(val || 'name')}
                            data={[
                                { value: 'name', label: 'Ordenar: Nome (A-Z)' },
                                { value: 'price_desc', label: 'Maior Preço' },
                                { value: 'price_asc', label: 'Menor Preço' },
                                { value: 'margin_desc', label: 'Maior Margem' },
                            ]}
                        />
                    </Group>

                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Text size="xs" fw={600} c="dimmed">
                            Quando o preço de um ingrediente mudar:
                        </Text>
                        <SegmentedControl
                            size="xs"
                            w={{ base: '100%', sm: 'auto' }}
                            disabled={updatingAutoRecalc}
                            value={settings.autoRecalculateRecipeCost ? 'auto' : 'manual'}
                            onChange={handleToggleAutoRecalc}
                            data={[
                                { label: 'Congelado c/ aviso', value: 'manual' },
                                { label: 'Recalcular auto', value: 'auto' },
                            ]}
                        />
                    </Group>
                </Stack>
            </Card>

            {recipes.length === 0 ? (
                <Card withBorder radius="md" p="xl">
                    <Stack align="center" gap="sm">
                        <Text ta="center" c="dimmed">Nenhuma receita cadastrada ainda.</Text>
                        <Button leftSection={<Plus size={16} />} onClick={openCreateForm}>
                            Criar primeira receita
                        </Button>
                    </Stack>
                </Card>
            ) : filteredRecipes.length === 0 ? (
                <Card withBorder radius="md" p="xl">
                    <Text ta="center" c="dimmed">Nenhuma receita encontrada para "{search}".</Text>
                </Card>
            ) : (
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                    {filteredRecipes.map((recipe) => {
                        const sellPrice = recipe.finalPrice || recipe.suggestedPrice || recipe.cost || 0;
                        const margin = sellPrice > 0
                            ? Math.round(((sellPrice - (recipe.cost || 0)) / sellPrice) * 100)
                            : 0;

                        return (
                            <Card
                                key={recipe.id}
                                withBorder
                                radius="md"
                                p="lg"
                                style={{ cursor: 'pointer', overflow: 'hidden' }}
                                onClick={() => setSelectedRecipe(recipe)}
                            >
                                {recipe.imageUrl && (
                                    <Card.Section mb="md">
                                        <Image src={recipe.imageUrl} h={150} alt={recipe.name} fit="cover" />
                                    </Card.Section>
                                )}
                                <Group justify="space-between" align="flex-start" mb="xs" wrap="nowrap">
                                    <Box style={{ minWidth: 0 }}>
                                        <Text fw={700} size="md" truncate>{recipe.name}</Text>
                                        <Text size="xs" c="dimmed">Ficha Técnica #{recipe.id}</Text>
                                    </Box>
                                    <Group gap={6} wrap="nowrap">
                                        <Badge color="emerald" variant="light" size="lg">
                                            {formatCurrency(sellPrice)}
                                        </Badge>
                                        <Tooltip label="Editar receita">
                                            <ActionIcon
                                                variant="subtle"
                                                color="blue"
                                                aria-label="Editar receita"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    openEditForm(recipe);
                                                }}
                                            >
                                                <Pencil size={15} />
                                            </ActionIcon>
                                        </Tooltip>
                                    </Group>
                                </Group>

                                {!settings.autoRecalculateRecipeCost && recipe.hasOutdatedIngredientCost && (
                                    <Badge
                                        color="yellow"
                                        variant="light"
                                        leftSection={<AlertTriangle size={12} />}
                                        mb="xs"
                                    >
                                        Preço de insumo atualizado
                                    </Badge>
                                )}

                                <Divider my="sm" />
                                <Group justify="space-between">
                                    <Box>
                                        <Text size="xs" c="dimmed">Custo Insumos</Text>
                                        <Text fw={600} size="sm">{formatCurrency(recipe.cost || 0)}</Text>
                                    </Box>
                                    <Box style={{ textAlign: 'right' }}>
                                        <Text size="xs" c="dimmed">Margem Aprox.</Text>
                                        <Text fw={700} size="sm" c="emerald.7">{margin}%</Text>
                                    </Box>
                                </Group>
                            </Card>
                        );
                    })}
                </SimpleGrid>
            )}

            <Modal
                opened={!!selectedRecipe}
                onClose={() => setSelectedRecipe(null)}
                title={selectedRecipe?.name || 'Detalhes da Receita'}
                centered
                size="md"
            >
                {selectedRecipe && (
                    <Stack gap="md">
                        {selectedRecipe.imageUrl && (
                            <Image
                                src={selectedRecipe.imageUrl}
                                alt={selectedRecipe.name}
                                h={180}
                                radius="md"
                                fit="cover"
                            />
                        )}

                        {!settings.autoRecalculateRecipeCost && selectedRecipe.hasOutdatedIngredientCost && (
                            <Alert color="yellow" icon={<AlertTriangle size={16} />} title="Preço de insumo atualizado">
                                <Text size="xs" mb="xs">
                                    O custo salvo desta receita é <strong>{formatCurrency(selectedRecipe.cost)}</strong>, mas o custo atual dos ingredientes é <strong>{formatCurrency(selectedRecipe.currentIngredientsCost)}</strong>.
                                </Text>
                                <Button
                                    size="compact-xs"
                                    color="yellow"
                                    variant="light"
                                    onClick={() => openEditForm(selectedRecipe)}
                                >
                                    Abrir edição para atualizar
                                </Button>
                            </Alert>
                        )}

                        {selectedRecipe.description && (
                            <Text size="sm" c="dimmed">
                                {selectedRecipe.description}
                            </Text>
                        )}

                        <Stack gap="xs">
                            <Group justify="space-between">
                                <Text size="sm" c="dimmed">Custo Base dos Insumos</Text>
                                <Text fw={600}>{formatCurrency(selectedRecipe.cost || 0)}</Text>
                            </Group>
                            {selectedRecipe.finalWeight ? (
                                <Group justify="space-between">
                                    <Text size="sm" c="dimmed">Peso Final</Text>
                                    <Text fw={600}>{selectedRecipe.finalWeight} g</Text>
                                </Group>
                            ) : null}
                            <Group justify="space-between">
                                <Text size="sm" c="dimmed">Sugerido (Venda Direta)</Text>
                                <Text fw={600}>{formatCurrency(selectedRecipe.suggestedPrice || selectedRecipe.cost || 0)}</Text>
                            </Group>
                            <Group justify="space-between">
                                <Text size="sm" c="dimmed">Sugerido (Plataforma / iFood)</Text>
                                <Text fw={600}>{formatCurrency(selectedRecipe.suggestedPlatformPrice || selectedRecipe.suggestedPrice || 0)}</Text>
                            </Group>
                            <Group justify="space-between">
                                <Text size="sm" c="dimmed">Preço Final</Text>
                                <Text fw={700} c="emerald.7">
                                    {formatCurrency(selectedRecipe.finalPrice || selectedRecipe.suggestedPrice || selectedRecipe.cost || 0)}
                                </Text>
                            </Group>
                        </Stack>

                        <Divider />
                        <Box>
                            <Text fw={700} size="sm" mb="xs">Ingredientes</Text>
                            {!selectedRecipe.ingredients || selectedRecipe.ingredients.length === 0 ? (
                                <Text size="xs" c="dimmed">Nenhum ingrediente vinculado.</Text>
                            ) : (
                                <Table.ScrollContainer minWidth={320}>
                                    <Table verticalSpacing="xs">
                                        <Table.Thead>
                                            <Table.Tr>
                                                <Table.Th>Ingrediente</Table.Th>
                                                <Table.Th>Qtd</Table.Th>
                                                <Table.Th>Custo</Table.Th>
                                            </Table.Tr>
                                        </Table.Thead>
                                        <Table.Tbody>
                                            {selectedRecipe.ingredients.map((ing) => (
                                                <Table.Tr key={ing.productId}>
                                                    <Table.Td>{ing.productName || `Produto #${ing.productId}`}</Table.Td>
                                                    <Table.Td>{ing.quantity} {ing.unit || 'g'}</Table.Td>
                                                    <Table.Td>{formatCurrency(ing.cost || 0)}</Table.Td>
                                                </Table.Tr>
                                            ))}
                                        </Table.Tbody>
                                    </Table>
                                </Table.ScrollContainer>
                            )}
                        </Box>

                        <Group justify="space-between" mt="sm" wrap="wrap">
                            <Button
                                variant="light"
                                color="red"
                                size="xs"
                                leftSection={<Trash2 size={14} />}
                                onClick={() => setDeleteRecipeId(selectedRecipe.id)}
                            >
                                Excluir
                            </Button>
                            <Group gap="xs">
                                <Button
                                    variant="light"
                                    color="gray"
                                    size="xs"
                                    leftSection={<Copy size={14} />}
                                    onClick={() => openDuplicateForm(selectedRecipe)}
                                >
                                    Duplicar
                                </Button>
                                <Button
                                    size="xs"
                                    leftSection={<Pencil size={14} />}
                                    onClick={() => openEditForm(selectedRecipe)}
                                >
                                    Editar Receita
                                </Button>
                            </Group>
                        </Group>
                    </Stack>
                )}
            </Modal>

            <ConfirmModal
                opened={!!deleteRecipeId}
                onClose={() => setDeleteRecipeId(null)}
                onConfirm={handleDeleteRecipe}
                title="Excluir Receita"
                message="Tem certeza que deseja excluir esta receita? Esta ação não pode ser desfeita."
                loading={deleting}
            />
        </Stack>
    );
}

export default Recipes;
