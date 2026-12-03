import { useState, useEffect } from 'react';
import {
    Button, Card, SimpleGrid, Group, Stack, Text, Title, Box, Badge,
    Modal, TextInput, NumberInput, Textarea, Grid, Divider, Select, Table, ActionIcon
} from '@mantine/core';
import { Plus, ChevronLeft, Save, Trash2, Sparkles } from 'lucide-react';
import { api, type Product, type Recipe } from '../services/api';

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

    // Detail modal
    const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

    // Create form
    const [name, setName] = useState('');
    const [finalWeight, setFinalWeight] = useState(0);
    const [fixedCostsPct, setFixedCostsPct] = useState(10);
    const [variableCostsPct, setVariableCostsPct] = useState(5);
    const [cardFeePct, setCardFeePct] = useState(2);
    const [platformFeePct, setPlatformFeePct] = useState(12);
    const [finalPriceInput, setFinalPriceInput] = useState(0);
    const [description, setDescription] = useState('');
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

    const handleAddIngredient = (productIdStr: string | null) => {
        if (!productIdStr) return;
        const pid = Number(productIdStr);
        if (selectedIngredients.some((i) => i.productId === pid)) return;
        setSelectedIngredients([...selectedIngredients, { productId: pid, quantity: 100 }]);
        setAddingProductId(null);
    };

    const handleSaveRecipe = async () => {
        if (!name.trim()) {
            alert('Informe o nome da receita.');
            return;
        }
        setSaving(true);
        try {
            await api.createRecipe({
                name,
                cost: Number(baseCost.toFixed(2)),
            });
            setName('');
            setFinalWeight(0);
            setFinalPriceInput(0);
            setDescription('');
            setSelectedIngredients([]);
            setIsCreating(false);
            await loadData();
        } catch (error) {
            console.error('Error saving recipe:', error);
            alert('Erro ao salvar receita.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteRecipe = async (id: number) => {
        if (!confirm('Deseja realmente excluir esta receita?')) return;
        try {
            await api.deleteRecipe(id);
            setSelectedRecipe(null);
            await loadData();
        } catch (error) {
            console.error('Error deleting recipe:', error);
            alert('Erro ao excluir receita.');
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
                        <Button leftSection={<Save size={16} />} onClick={handleSaveRecipe} loading={saving}>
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
                                    <NumberInput
                                        label="Peso Final (g)"
                                        min={0}
                                        maw={220}
                                        value={finalWeight}
                                        onChange={(val) => setFinalWeight(Number(val) || 0)}
                                    />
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
                                style={{ cursor: 'pointer' }}
                                onClick={() => setSelectedRecipe(recipe)}
                            >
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
            >
                {selectedRecipe && (
                    <Stack gap="sm">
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
                        <Group justify="flex-end" mt="md">
                            <Button
                                variant="light"
                                color="red"
                                leftSection={<Trash2 size={15} />}
                                onClick={() => handleDeleteRecipe(selectedRecipe.id)}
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
        </Stack>
    );
}

export default Recipes;
