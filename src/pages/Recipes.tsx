import { useState, useEffect } from 'react';
import {
    Button, Card, SimpleGrid, Group, Stack, Text, Title, Box, Badge,
    Modal, TextInput, NumberInput, Textarea, Grid, Divider, Select, Table,
    ActionIcon, FileInput, Image, Loader
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Plus, ChevronLeft, Save, Trash2, Sparkles, Upload } from 'lucide-react';
import { api, type Product, type Recipe } from '../services/api';
import { ConfirmModal } from '../components/ConfirmModal';

interface SelectedIngredient {
    productId: number;
    quantity: number;
}

function Recipes() {
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    // View mode: catalog | create
    const [isCreating, setIsCreating] = useState(false);
    const [saving, setSaving] = useState(false);

    // Detail modal & delete confirm
    const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
    const [deleteRecipeId, setDeleteRecipeId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Create form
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
        try {
            const [recipesRes, productsRes] = await Promise.all([
                api.getRecipes(),
                api.getProducts(),
            ]);
            if (recipesRes.isSuccess && recipesRes.data) setRecipes(recipesRes.data);
            if (productsRes.isSuccess && productsRes.data) setProducts(productsRes.data);
        } catch (error) {
            console.error('Error loading recipes:', error);
        } finally {
            setLoading(false);
        }
    };

    const baseCost = selectedIngredients.reduce((acc, ing) => {
        const prod = products.find((p) => p.id === ing.productId);
        if (!prod || prod.packageQuantity <= 0) return acc;
        return acc + (prod.price / prod.packageQuantity) * ing.quantity;
    }, 0);

    const internalTaxesPct = fixedCostsPct + variableCostsPct;
    const taxesAmount = baseCost * (internalTaxesPct / 100);
    const costWithTaxes = baseCost + taxesAmount;
    const profitMarginPct = 35;
    const suggestedPrice = costWithTaxes * (1 + profitMarginPct / 100);
    const activeFinalPrice = finalPriceInput > 0 ? finalPriceInput : suggestedPrice;
    const companyProfit = activeFinalPrice * 0.2;
    const salaryProfit = Math.max(0, activeFinalPrice - costWithTaxes - companyProfit);
    const pricePerKg = finalWeight > 0 ? (activeFinalPrice / finalWeight) * 1000 : 0;

    const handleImageUpload = async (file: File | null) => {
        if (!file) {
            setImageUrl('');
            setImageStatus('idle');
            setImageError('');
            return;
        }
        setImageStatus('uploading');
        setImageError('');
        try {
            const res = await api.uploadRecipeImage(file);
            if (res.isSuccess && res.data) {
                setImageUrl(res.data);
                setImageStatus('success');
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
        try {
            await api.createRecipe({
                name,
                cost: Number(baseCost.toFixed(2)),
                finalPrice: Number(activeFinalPrice.toFixed(2)),
                imageUrl: imageUrl || undefined,
                ingredients: selectedIngredients,
            });
            setName('');
            setFinalWeight(0);
            setFinalPriceInput(0);
            setDescription('');
            setImageUrl('');
            setSelectedIngredients([]);
            setIsCreating(false);
            notifications.show({ title: 'Sucesso', message: 'Receita salva com sucesso!', color: 'emerald' });
            await loadData();
        } catch (error) {
            console.error('Error saving recipe:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao salvar receita.', color: 'red' });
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

    if (loading) {
        return <Text ta="center" py="xl" c="dimmed">Carregando receitas...</Text>;
    }

    if (isCreating) {
        return (
            <Stack gap="lg">
                <Group justify="space-between" align="center">
                    <Group gap="sm">
                        <Button
                            variant="subtle"
                            color="gray"
                            leftSection={<ChevronLeft size={16} />}
                            onClick={() => setIsCreating(false)}
                        >
                            Voltar
                        </Button>
                        <Text fw={700} size="lg">Nova Ficha Técnica</Text>
                    </Group>
                    <Group>
                        <Button variant="default" onClick={() => setIsCreating(false)} disabled={saving}>
                            Cancelar
                        </Button>
                        <Button leftSection={<Save size={16} />} onClick={handleSaveRecipe} loading={saving} disabled={imageStatus === 'uploading'}>
                            Salvar Receita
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
                                        onChange={(e) => setName(e.currentTarget.value)}
                                    />
                                    <Group align="flex-end">
                                        <NumberInput
                                            label="Peso Final (g)"
                                            min={0}
                                            w={200}
                                            value={finalWeight}
                                            onChange={(val) => setFinalWeight(Number(val) || 0)}
                                        />
                                        <FileInput
                                            label="Imagem da Receita"
                                            placeholder="Selecionar imagem..."
                                            accept="image/png,image/jpeg,image/webp"
                                            leftSection={<Upload size={15} />}
                                            clearable
                                            style={{ flex: 1 }}
                                            onChange={handleImageUpload}
                                        />
                                    </Group>
                                    {imageStatus === 'uploading' && (
                                        <Group gap="xs">
                                            <Loader size="xs" />
                                            <Text size="xs" c="dimmed">Enviando imagem...</Text>
                                        </Group>
                                    )}
                                    {imageStatus === 'error' && (
                                        <Text size="xs" c="red" fw={500}>{imageError}</Text>
                                    )}
                                    {imageStatus === 'success' && imageUrl && (
                                        <Stack gap="xs">
                                            <Badge color="emerald" variant="light" w="fit-content">
                                                Imagem carregada com sucesso
                                            </Badge>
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
                                    <SimpleGrid cols={2}>
                                        <NumberInput
                                            label="Custos Fixos/Impostos (%)"
                                            value={fixedCostsPct}
                                            onChange={(val) => setFixedCostsPct(Number(val) || 0)}
                                        />
                                        <NumberInput
                                            label="Custos Variáveis (%)"
                                            value={variableCostsPct}
                                            onChange={(val) => setVariableCostsPct(Number(val) || 0)}
                                        />
                                        <NumberInput
                                            label="Taxa Cartão Prevista (%)"
                                            value={cardFeePct}
                                            onChange={(val) => setCardFeePct(Number(val) || 0)}
                                        />
                                        <NumberInput
                                            label="Taxa Plataforma Prevista (%)"
                                            value={platformFeePct}
                                            onChange={(val) => setPlatformFeePct(Number(val) || 0)}
                                        />
                                    </SimpleGrid>
                                </Stack>
                            </Card>

                            <Card withBorder radius="md" p="lg">
                                <Group justify="space-between" mb="md">
                                    <Text fw={700} size="sm">2. Ingredientes (Custo)</Text>
                                    <Select
                                        placeholder="+ Adicionar"
                                        size="xs"
                                        w={200}
                                        data={products
                                            .filter((p) => !selectedIngredients.some((i) => i.productId === p.id))
                                            .map((p) => ({ value: String(p.id), label: p.name }))}
                                        value={addingProductId}
                                        onChange={handleAddIngredient}
                                    />
                                </Group>

                                <Table verticalSpacing="xs">
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th>Item</Table.Th>
                                            <Table.Th>Qtd</Table.Th>
                                            <Table.Th>Custo</Table.Th>
                                            <Table.Th />
                                        </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>
                                        {selectedIngredients.map((ing) => {
                                            const prod = products.find((p) => p.id === ing.productId);
                                            const cost = prod && prod.packageQuantity > 0
                                                ? (prod.price / prod.packageQuantity) * ing.quantity
                                                : 0;
                                            return (
                                                <Table.Tr key={ing.productId}>
                                                    <Table.Td>{prod?.name || 'Ingrediente'}</Table.Td>
                                                    <Table.Td>
                                                        <NumberInput
                                                            size="xs"
                                                            w={90}
                                                            min={1}
                                                            value={ing.quantity}
                                                            onChange={(val) =>
                                                                setSelectedIngredients((prev) =>
                                                                    prev.map((i) =>
                                                                        i.productId === ing.productId
                                                                            ? { ...i, quantity: Number(val) || 0 }
                                                                            : i
                                                                    )
                                                                )
                                                            }
                                                        />
                                                    </Table.Td>
                                                    <Table.Td>R$ {cost.toFixed(2)}</Table.Td>
                                                    <Table.Td>
                                                        <ActionIcon
                                                            variant="subtle"
                                                            color="red"
                                                            onClick={() =>
                                                                setSelectedIngredients((prev) =>
                                                                    prev.filter((i) => i.productId !== ing.productId)
                                                                )
                                                            }
                                                        >
                                                            <Trash2 size={14} />
                                                        </ActionIcon>
                                                    </Table.Td>
                                                </Table.Tr>
                                            );
                                        })}
                                    </Table.Tbody>
                                </Table>
                                <Group justify="flex-end" mt="md">
                                    <Text size="xs" fw={700} c="dimmed">CUSTO BASE TOTAL:</Text>
                                    <Text size="sm" fw={700} c="emerald.7">R$ {baseCost.toFixed(2)}</Text>
                                </Group>
                            </Card>

                            <Card withBorder radius="md" p="lg">
                                <Group justify="space-between" mb="sm">
                                    <Group gap={6}>
                                        <Sparkles size={16} color="#7c3aed" />
                                        <Text fw={700} size="sm">Marketing & IA</Text>
                                    </Group>
                                    <Button
                                        variant="light"
                                        color="violet"
                                        size="xs"
                                        onClick={() =>
                                            setDescription(`${name || 'Receita'} artesanal preparada com ingredientes selecionados.`)
                                        }
                                    >
                                        Gerar Descrição
                                    </Button>
                                </Group>
                                <Textarea
                                    label="Descrição Cardápio"
                                    placeholder="Descrição atraente para o cliente final..."
                                    value={description}
                                    onChange={(e) => setDescription(e.currentTarget.value)}
                                />
                            </Card>
                        </Stack>
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, md: 4 }}>
                        <Stack gap="md">
                            <Card withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
                                <Box bg="#0f172a" c="white" p="md">
                                    <Text fw={700} size="sm">Precificação</Text>
                                </Box>
                                <Stack gap="sm" p="md">
                                    <Text size="xs" fw={700} c="dimmed">1. COMPOSIÇÃO DE CUSTO</Text>
                                    <Group justify="space-between">
                                        <Text size="xs">Custo Insumos (Base)</Text>
                                        <Text size="xs" fw={600}>R$ {baseCost.toFixed(2)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="xs">Impostos/C.Fixos (+{internalTaxesPct}%)</Text>
                                        <Text size="xs" c="red.6">+ R$ {taxesAmount.toFixed(2)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="sm" fw={700}>Custo Com Impostos</Text>
                                        <Text size="sm" fw={700}>R$ {costWithTaxes.toFixed(2)}</Text>
                                    </Group>

                                    <Divider my={4} />
                                    <Text size="xs" fw={700} c="dimmed">2. VALOR DE VENDA</Text>
                                    <Box className="info-box-green">
                                        <Group justify="space-between" mb={6}>
                                            <Text size="xs">Sugerido (Lucro {profitMarginPct}%)</Text>
                                            <Text size="xs" fw={700}>R$ {suggestedPrice.toFixed(2)}</Text>
                                        </Group>
                                        <NumberInput
                                            label="PREÇO FINAL (R$)"
                                            decimalScale={2}
                                            fixedDecimalScale
                                            min={0}
                                            value={finalPriceInput}
                                            onChange={(val) => setFinalPriceInput(Number(val) || 0)}
                                        />
                                    </Box>

                                    <Divider my={4} />
                                    <Text size="xs" fw={700} c="dimmed">3. DISTRIBUIÇÃO DO LUCRO</Text>
                                    <Group justify="space-between">
                                        <Text size="xs">Lucro Empresa (20%)</Text>
                                        <Text size="xs" fw={600} c="blue.6">R$ {companyProfit.toFixed(2)}</Text>
                                    </Group>
                                    <Group justify="space-between">
                                        <Text size="xs">Lucro Salário (Restante)</Text>
                                        <Text size="xs" fw={600} c="emerald.7">R$ {salaryProfit.toFixed(2)}</Text>
                                    </Group>
                                </Stack>
                            </Card>

                            <Box className="card-dark">
                                <Text size="xs" fw={700} c="gray.4" mb="xs">INDICADORES</Text>
                                <Group justify="space-between">
                                    <Box>
                                        <Text size="xs" c="gray.4">Preço por Kg</Text>
                                        <Text fw={700} size="lg" c="emerald.4">R$ {pricePerKg.toFixed(2)}</Text>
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
            </Stack>
        );
    }

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center">
                <Box>
                    <Title order={2}>Catálogo de Receitas</Title>
                    <Text size="sm" c="dimmed">Gerencie suas fichas técnicas e precificação.</Text>
                </Box>
                <Button leftSection={<Plus size={16} />} onClick={() => setIsCreating(true)}>
                    Nova Receita
                </Button>
            </Group>

            {recipes.length === 0 ? (
                <Card withBorder radius="md" p="xl">
                    <Text ta="center" c="dimmed">Nenhuma receita cadastrada.</Text>
                </Card>
            ) : (
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                    {recipes.map((recipe) => {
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
                                <Group justify="space-between" align="flex-start" mb="xs">
                                    <Box>
                                        <Text fw={700} size="md">{recipe.name}</Text>
                                        <Text size="xs" c="dimmed">Ficha Técnica #{recipe.id}</Text>
                                    </Box>
                                    <Badge color="emerald" variant="light" size="lg">
                                        R$ {sellPrice.toFixed(2)}
                                    </Badge>
                                </Group>
                                <Divider my="sm" />
                                <Group justify="space-between">
                                    <Box>
                                        <Text size="xs" c="dimmed">Custo Insumos</Text>
                                        <Text fw={600} size="sm">R$ {(recipe.cost || 0).toFixed(2)}</Text>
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
                        <Stack gap="xs">
                            <Group justify="space-between">
                                <Text size="sm" c="dimmed">Custo Base dos Insumos</Text>
                                <Text fw={600}>R$ {(selectedRecipe.cost || 0).toFixed(2)}</Text>
                            </Group>
                            <Group justify="space-between">
                                <Text size="sm" c="dimmed">Preço Sugerido</Text>
                                <Text fw={600}>R$ {(selectedRecipe.suggestedPrice || selectedRecipe.cost || 0).toFixed(2)}</Text>
                            </Group>
                            <Group justify="space-between">
                                <Text size="sm" c="dimmed">Preço Final</Text>
                                <Text fw={700} c="emerald.7">
                                    R$ {(selectedRecipe.finalPrice || selectedRecipe.suggestedPrice || selectedRecipe.cost || 0).toFixed(2)}
                                </Text>
                            </Group>
                        </Stack>

                        <Divider />
                        <Box>
                            <Text fw={700} size="sm" mb="xs">Ingredientes</Text>
                            {!selectedRecipe.ingredients || selectedRecipe.ingredients.length === 0 ? (
                                <Text size="xs" c="dimmed">Nenhum ingrediente vinculado.</Text>
                            ) : (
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
                                                <Table.Td>R$ {(ing.cost || 0).toFixed(2)}</Table.Td>
                                            </Table.Tr>
                                        ))}
                                    </Table.Tbody>
                                </Table>
                            )}
                        </Box>

                        <Group justify="flex-end" mt="sm">
                            <Button
                                variant="light"
                                color="red"
                                leftSection={<Trash2 size={15} />}
                                onClick={() => setDeleteRecipeId(selectedRecipe.id)}
                            >
                                Excluir Receita
                            </Button>
                            <Button variant="default" onClick={() => setSelectedRecipe(null)}>
                                Fechar
                            </Button>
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
