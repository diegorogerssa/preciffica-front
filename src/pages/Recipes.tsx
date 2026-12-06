import { useState, useEffect, useMemo } from 'react';
import {
    Button, Card, SimpleGrid, Group, Stack, Text, Title, Box, Badge,
    Modal, TextInput, NumberInput, Textarea, Grid, Divider, Select, Table,
    ActionIcon, FileInput, Image, Loader, Alert, Tooltip, Radio, Switch, Autocomplete
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    Plus, ChevronLeft, Save, Trash2, Upload, Pencil, Copy, Search,
    AlertTriangle, RefreshCw, X, Check, Settings as SettingsIcon, Star
} from 'lucide-react';
import { api, type Product, type Recipe, type RecipeImage, type StoreCategory, type GlobalSettings } from '../services/api';
import { CATALOG_CATEGORIES } from '../constants/catalogCategories';
import { CardImageCarousel } from '../components/CardImageCarousel';
import { ConfirmModal } from '../components/ConfirmModal';
import { formatCurrency, toNumeric, DECIMAL_SEPARATORS } from '../utils/format';

interface SelectedIngredient {
    productId: number;
    quantity: number | string;
}

function Recipes() {
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [storeCategories, setStoreCategories] = useState<StoreCategory[]>([]);
    const [settings, setSettings] = useState<GlobalSettings>({
        defaultProfitPercentage: 100,
        defaultYield: 1,
        defaultCardFeePercentage: 2,
        defaultPlatformFeePercentage: 12,
        companyProfitPercentage: 10,
        salaryProfitPercentage: 90,
        autoRecalculateRecipeCost: false,
    });
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [updatingAutoRecalc, setUpdatingAutoRecalc] = useState(false);
    const [recipeConfigOpen, setRecipeConfigOpen] = useState(false);

    // Catalog filters
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState<string>('name');

    // View mode: catalog | form (create or edit)
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRecipeId, setEditingRecipeId] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

    // Add Ingredient Modal (mobile-friendly)
    const [ingredientModalOpen, setIngredientModalOpen] = useState(false);
    const [ingredientSearch, setIngredientSearch] = useState('');
    const [pickingProduct, setPickingProduct] = useState<Product | null>(null);
    const [pickingQty, setPickingQty] = useState<number | string>('');

    // Detail modal & delete confirm
    const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
    const [deleteRecipeId, setDeleteRecipeId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Recipe form state (number | string so user can freely clear any field)
    const [name, setName] = useState('');
    const [fixedVariableCostsPct, setFixedVariableCostsPct] = useState<number | string>(30);
    const [profitPct, setProfitPct] = useState<number | string>(100);
    const [yieldQty, setYieldQty] = useState<number | string>(1);
    const [cardFeePct, setCardFeePct] = useState<number | string>(2);
    const [platformFeePct, setPlatformFeePct] = useState<number | string>(12);
    const [finalPriceInput, setFinalPriceInput] = useState<number | string>('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('');
    const [isFeatured, setIsFeatured] = useState<boolean>(false);
    const [recipeImages, setRecipeImages] = useState<RecipeImage[]>([]);
    const [showInCatalog, setShowInCatalog] = useState<boolean>(true);
    const [uploadingImages, setUploadingImages] = useState(false);
    const [imageError, setImageError] = useState('');
    const [selectedIngredients, setSelectedIngredients] = useState<SelectedIngredient[]>([]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const [recipesRes, productsRes, settingsRes, categoriesRes] = await Promise.all([
                api.getRecipes(),
                api.getProducts(),
                api.getSettings(),
                api.getCategories().catch(() => ({ isSuccess: false, data: [] as StoreCategory[], message: '' })),
            ]);
            if (recipesRes.isSuccess && recipesRes.data) setRecipes(recipesRes.data);
            if (productsRes.isSuccess && productsRes.data) setProducts(productsRes.data);
            if (categoriesRes.isSuccess && categoriesRes.data) setStoreCategories(categoriesRes.data);
            if (settingsRes.isSuccess && settingsRes.data) {
                setSettings({
                    id: settingsRes.data.id,
                    defaultProfitPercentage: settingsRes.data.defaultProfitPercentage ?? 100,
                    defaultYield: settingsRes.data.defaultYield && settingsRes.data.defaultYield > 0 ? settingsRes.data.defaultYield : 1,
                    defaultCardFeePercentage: settingsRes.data.defaultCardFeePercentage ?? 2,
                    defaultPlatformFeePercentage: settingsRes.data.defaultPlatformFeePercentage ?? 12,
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
        setFixedVariableCostsPct(30);
        setProfitPct(settings.defaultProfitPercentage ?? 100);
        setYieldQty(settings.defaultYield && settings.defaultYield > 0 ? settings.defaultYield : 1);
        setCardFeePct(settings.defaultCardFeePercentage ?? 2);
        setPlatformFeePct(settings.defaultPlatformFeePercentage ?? 12);
        setFinalPriceInput('');
        setDescription('');
        setCategory('');
        setIsFeatured(false);
        setRecipeImages([]);
        setShowInCatalog(true);
        setUploadingImages(false);
        setImageError('');
        setSelectedIngredients([]);
        setIsDirty(false);
    };

    const normalizeRecipeImages = (recipe: Recipe, clearPublicIds = false): RecipeImage[] => {
        const list = (recipe.images && recipe.images.length > 0
            ? [...recipe.images].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            : recipe.imageUrl
                ? [{ url: recipe.imageUrl, publicId: recipe.imagePublicId || '', sortOrder: 0 }]
                : []
        ).slice(0, 5);

        return list.map((img, idx) => ({
            url: img.url,
            publicId: clearPublicIds ? '' : (img.publicId || ''),
            sortOrder: idx,
        }));
    };

    const openCreateForm = () => {
        resetForm();
        setIsFormOpen(true);
    };

    const openEditForm = (recipe: Recipe) => {
        setEditingRecipeId(recipe.id);
        setName(recipe.name || '');
        const unifiedCosts = Number(((recipe.fixedCostsPercentage ?? 0) + (recipe.variableCostsPercentage ?? 0)).toFixed(2));
        setFixedVariableCostsPct(unifiedCosts);
        setProfitPct(recipe.profitPercentage ?? settings.defaultProfitPercentage ?? 100);
        setYieldQty(recipe.yield && recipe.yield > 0 ? recipe.yield : 1);
        setCardFeePct(recipe.cardFeePercentage ?? 0);
        setPlatformFeePct(recipe.platformFeePercentage ?? 0);
        setFinalPriceInput(recipe.finalPrice && recipe.finalPrice > 0 ? recipe.finalPrice : '');
        setDescription(recipe.description || '');
        setCategory(recipe.category || '');
        setIsFeatured(recipe.isFeatured ?? false);
        setRecipeImages(normalizeRecipeImages(recipe, false));
        setShowInCatalog(recipe.showInCatalog ?? true);
        setUploadingImages(false);
        setImageError('');
        setSelectedIngredients(
            (recipe.ingredients || []).map((i) => ({
                productId: i.productId,
                quantity: i.quantity,
            }))
        );
        setIsDirty(false);
        setSelectedRecipe(null);
        setIsFormOpen(true);
    };

    const openDuplicateForm = (recipe: Recipe) => {
        setEditingRecipeId(null);
        setName(`${recipe.name} (Cópia)`);
        const unifiedCosts = Number(((recipe.fixedCostsPercentage ?? 0) + (recipe.variableCostsPercentage ?? 0)).toFixed(2));
        setFixedVariableCostsPct(unifiedCosts);
        setProfitPct(recipe.profitPercentage ?? settings.defaultProfitPercentage ?? 100);
        setYieldQty(recipe.yield && recipe.yield > 0 ? recipe.yield : 1);
        setCardFeePct(recipe.cardFeePercentage ?? 0);
        setPlatformFeePct(recipe.platformFeePercentage ?? 0);
        setFinalPriceInput(recipe.finalPrice && recipe.finalPrice > 0 ? recipe.finalPrice : '');
        setDescription(recipe.description || '');
        setCategory(recipe.category || '');
        setIsFeatured(false);
        setRecipeImages(normalizeRecipeImages(recipe, true));
        setShowInCatalog(recipe.showInCatalog ?? true);
        setUploadingImages(false);
        setImageError('');
        setSelectedIngredients(
            (recipe.ingredients || []).map((i) => ({
                productId: i.productId,
                quantity: i.quantity,
            }))
        );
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
                defaultProfitPercentage: settings.defaultProfitPercentage ?? 100,
                defaultYield: settings.defaultYield ?? 1,
                defaultCardFeePercentage: settings.defaultCardFeePercentage ?? 2,
                defaultPlatformFeePercentage: settings.defaultPlatformFeePercentage ?? 12,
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

    // Numeric values for calculation
    const fixedVariableCostsNum = toNumeric(fixedVariableCostsPct);
    const profitPctNum = Math.max(0, toNumeric(profitPct));
    const yieldNum = Math.max(1, toNumeric(yieldQty) || 1);
    const cardFeeNum = toNumeric(cardFeePct);
    const platformFeeNum = toNumeric(platformFeePct);
    const finalPriceNum = toNumeric(finalPriceInput);

    // Pricing calculations (Planilha 2025 Markup + Yield + GlobalSettings Profit Split)
    const baseCost = selectedIngredients.reduce((acc, ing) => {
        const prod = products.find((p) => p.id === ing.productId);
        if (!prod || prod.packageQuantity <= 0) return acc;
        return acc + (prod.price / prod.packageQuantity) * toNumeric(ing.quantity);
    }, 0);

    // Automatic approximate recipe weight in grams (g, kg*1000, ml~1g, l*1000; ignores 'un')
    const approxWeightGrams = selectedIngredients.reduce((acc, ing) => {
        const prod = products.find((p) => p.id === ing.productId);
        const qty = toNumeric(ing.quantity);
        if (!prod || qty <= 0) return acc;
        const unit = (prod.unit || 'g').trim().toLowerCase();
        if (unit === 'g' || unit === 'ml') return acc + qty;
        if (unit === 'kg' || unit === 'l') return acc + qty * 1000;
        return acc;
    }, 0);

    const formatApproxWeight = (grams: number) => {
        if (grams <= 0) return '0 g';
        if (grams >= 1000) {
            const kgStr = (grams / 1000).toLocaleString('pt-BR', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
            });
            const gStr = Math.round(grams).toLocaleString('pt-BR');
            return `${kgStr} kg (${gStr} g)`;
        }
        return `${Math.round(grams).toLocaleString('pt-BR')} g`;
    };

    const internalTaxesPct = fixedVariableCostsNum;
    const taxesAmount = baseCost * (internalTaxesPct / 100);
    const costWithTaxes = baseCost + taxesAmount;
    const unitCostWithTaxes = costWithTaxes / yieldNum;

    const companyProfitPct = settings.companyProfitPercentage;
    const salaryProfitPct = settings.salaryProfitPercentage;
    const totalSplitPct = companyProfitPct + salaryProfitPct;

    const totalBaseSale = costWithTaxes * (1 + profitPctNum / 100);
    const unitBaseSale = totalBaseSale / yieldNum;

    const directDenominator = 1 - cardFeeNum / 100;
    const platformDenominator = 1 - platformFeeNum / 100;

    const directInvalid = directDenominator <= 0;
    const platformInvalid = platformDenominator <= 0;

    const suggestedDirectPrice = !directInvalid ? unitBaseSale / directDenominator : 0;
    const suggestedPlatformPrice = !platformInvalid ? unitBaseSale / platformDenominator : 0;

    const activeFinalPrice = finalPriceNum > 0 ? finalPriceNum : suggestedDirectPrice;
    const cardFeeAmount = activeFinalPrice * (cardFeeNum / 100);
    const netProfitOnFinal = Math.max(0, activeFinalPrice - unitCostWithTaxes - cardFeeAmount);
    const companyShareRatio = totalSplitPct > 0 ? companyProfitPct / totalSplitPct : 0.1;
    const companyProfit = netProfitOnFinal * companyShareRatio;
    const salaryProfit = Math.max(0, netProfitOnFinal - companyProfit);
    const pricePerKg = approxWeightGrams > 0 ? ((activeFinalPrice * yieldNum) / approxWeightGrams) * 1000 : 0;

    const handleImagesUpload = async (files: File[]) => {
        if (!files || files.length === 0) return;
        const remainingSlots = 5 - recipeImages.length;
        if (remainingSlots <= 0) {
            notifications.show({
                title: 'Limite atingido',
                message: 'Cada receita pode ter no máximo 5 fotos.',
                color: 'yellow',
            });
            return;
        }

        const filesToUpload = files.slice(0, remainingSlots);
        if (files.length > remainingSlots) {
            notifications.show({
                title: 'Algumas fotos foram ignoradas',
                message: `Foram enviadas apenas ${remainingSlots} foto(s) para respeitar o limite de 5 por receita.`,
                color: 'yellow',
            });
        }

        setUploadingImages(true);
        setImageError('');
        try {
            const uploaded: RecipeImage[] = [];
            for (const file of filesToUpload) {
                const res = await api.uploadRecipeImage(file);
                if (res.isSuccess && res.data) {
                    uploaded.push({
                        url: res.data.url,
                        publicId: res.data.publicId || '',
                    });
                } else {
                    setImageError(res.message || `Erro ao enviar ${file.name}.`);
                }
            }

            if (uploaded.length > 0) {
                setRecipeImages((prev) =>
                    [...prev, ...uploaded].slice(0, 5).map((img, idx) => ({ ...img, sortOrder: idx }))
                );
                setIsDirty(true);
            }
        } catch (error) {
            console.error('Error uploading images:', error);
            setImageError(error instanceof Error ? error.message : 'Erro ao enviar imagens.');
        } finally {
            setUploadingImages(false);
        }
    };

    const handleSetCoverImage = (index: number) => {
        if (index <= 0 || index >= recipeImages.length) return;
        setRecipeImages((prev) => {
            const picked = prev[index];
            const rest = prev.filter((_, i) => i !== index);
            return [picked, ...rest].map((img, idx) => ({ ...img, sortOrder: idx }));
        });
        setIsDirty(true);
    };

    const handleRemoveRecipeImage = (index: number) => {
        setRecipeImages((prev) =>
            prev.filter((_, i) => i !== index).map((img, idx) => ({ ...img, sortOrder: idx }))
        );
        setIsDirty(true);
    };

    const categoryAutocompleteOptions = useMemo(() => {
        const seen = new Set<string>();
        const result: string[] = [];
        for (const cat of storeCategories) {
            const nameTrimmed = cat.name.trim();
            if (nameTrimmed && !seen.has(nameTrimmed.toLowerCase())) {
                seen.add(nameTrimmed.toLowerCase());
                result.push(nameTrimmed);
            }
        }
        for (const fallback of CATALOG_CATEGORIES) {
            if (!seen.has(fallback.toLowerCase())) {
                seen.add(fallback.toLowerCase());
                result.push(fallback);
            }
        }
        return result;
    }, [storeCategories]);

    const availableProductsForModal = useMemo(() => {
        const q = ingredientSearch.trim().toLowerCase();
        return products
            .filter((p) => !selectedIngredients.some((i) => i.productId === p.id))
            .filter((p) => !q || p.name.toLowerCase().includes(q));
    }, [products, selectedIngredients, ingredientSearch]);

    const openIngredientModal = () => {
        setIngredientSearch('');
        setPickingProduct(null);
        setPickingQty('');
        setIngredientModalOpen(true);
    };

    const handleConfirmAddIngredient = () => {
        if (!pickingProduct) return;
        const qtyVal = toNumeric(pickingQty);
        if (qtyVal <= 0) {
            notifications.show({
                title: 'Atenção',
                message: 'Informe uma quantidade maior que zero.',
                color: 'yellow',
            });
            return;
        }
        setSelectedIngredients((prev) => [
            ...prev,
            { productId: pickingProduct.id, quantity: qtyVal },
        ]);
        setIsDirty(true);
        setPickingProduct(null);
        setPickingQty('');
        setIngredientSearch('');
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
        const orderedImages = recipeImages.slice(0, 5).map((img, idx) => ({
            url: img.url,
            publicId: img.publicId || undefined,
            sortOrder: idx,
        }));

        const payload = {
            name: name.trim(),
            cost: Number(baseCost.toFixed(2)),
            finalWeight: Number(approxWeightGrams.toFixed(2)),
            description: description.trim() || undefined,
            category: category.trim() || undefined,
            isFeatured,
            fixedCostsPercentage: Number(fixedVariableCostsNum),
            variableCostsPercentage: 0,
            profitPercentage: Number(profitPctNum),
            yield: Number(yieldNum),
            cardFeePercentage: Number(cardFeeNum),
            platformFeePercentage: Number(platformFeeNum),
            suggestedPrice: Number(suggestedDirectPrice.toFixed(2)),
            suggestedPlatformPrice: Number(suggestedPlatformPrice.toFixed(2)),
            finalPrice: Number(activeFinalPrice.toFixed(2)),
            imageUrl: orderedImages[0]?.url || undefined,
            imagePublicId: orderedImages[0]?.publicId || undefined,
            images: orderedImages,
            showInCatalog,
            ingredients: selectedIngredients
                .map((i) => ({ productId: i.productId, quantity: toNumeric(i.quantity) }))
                .filter((i) => i.quantity > 0),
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
        const pickingCostPreview =
            pickingProduct && pickingProduct.packageQuantity > 0
                ? (pickingProduct.price / pickingProduct.packageQuantity) * toNumeric(pickingQty)
                : 0;

        return (
            <Stack gap="lg" className="has-sticky-form-bar">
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
                    <Group gap="xs" visibleFrom="md">
                        <Button variant="default" onClick={handleRequestCloseForm} disabled={saving}>
                            Cancelar
                        </Button>
                        <Button
                            leftSection={<Save size={16} />}
                            onClick={handleSaveRecipe}
                            loading={saving}
                            disabled={uploadingImages}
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
                                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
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
                                        <Autocomplete
                                            label="Categoria (para Vitrine)"
                                            placeholder="Ex: Bolos de Festa"
                                            description="Puxa categorias da aba Vitrine ou digite uma nova."
                                            data={categoryAutocompleteOptions}
                                            value={category}
                                            maxLength={60}
                                            onChange={(val) => {
                                                setCategory(val);
                                                setIsDirty(true);
                                            }}
                                        />
                                    </SimpleGrid>

                                    <Box>
                                        <Group justify="space-between" mb={4}>
                                            <Text size="sm" fw={500}>
                                                Fotos da Receita ({recipeImages.length}/5)
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                                A 1ª foto é a capa na vitrine
                                            </Text>
                                        </Group>
                                        <FileInput
                                            multiple
                                            placeholder={
                                                recipeImages.length >= 5
                                                    ? 'Limite de 5 fotos atingido'
                                                    : 'Selecionar até 5 fotos (JPG, PNG, WEBP)...'
                                            }
                                            accept="image/png,image/jpeg,image/webp"
                                            leftSection={<Upload size={15} />}
                                            disabled={recipeImages.length >= 5 || uploadingImages}
                                            value={[]}
                                            onChange={handleImagesUpload}
                                        />
                                        {uploadingImages && (
                                            <Group gap="xs" mt="xs">
                                                <Loader size="xs" />
                                                <Text size="xs" c="dimmed">Enviando foto(s)...</Text>
                                            </Group>
                                        )}
                                        {imageError && (
                                            <Text size="xs" c="red" fw={500} mt="xs">{imageError}</Text>
                                        )}
                                        {recipeImages.length > 0 && (
                                            <SimpleGrid cols={{ base: 2, sm: 3, md: 5 }} spacing="xs" mt="sm">
                                                {recipeImages.map((img, index) => (
                                                    <Card
                                                        key={`${img.url}-${index}`}
                                                        withBorder
                                                        radius="md"
                                                        p={4}
                                                        style={{ position: 'relative', overflow: 'hidden' }}
                                                    >
                                                        <Image
                                                            src={img.url}
                                                            alt={`Foto ${index + 1} da receita`}
                                                            h={96}
                                                            radius="sm"
                                                            fit="cover"
                                                        />
                                                        {index === 0 && (
                                                            <Badge
                                                                size="xs"
                                                                color="emerald"
                                                                style={{ position: 'absolute', top: 8, left: 8 }}
                                                            >
                                                                Capa
                                                            </Badge>
                                                        )}
                                                        <ActionIcon
                                                            size="xs"
                                                            color="red"
                                                            variant="filled"
                                                            radius="xl"
                                                            aria-label="Remover foto"
                                                            style={{ position: 'absolute', top: 8, right: 8 }}
                                                            onClick={() => handleRemoveRecipeImage(index)}
                                                        >
                                                            <X size={11} />
                                                        </ActionIcon>
                                                        {index > 0 && (
                                                            <Button
                                                                size="compact-xs"
                                                                variant="light"
                                                                color="emerald"
                                                                fullWidth
                                                                mt={4}
                                                                leftSection={<Star size={11} />}
                                                                onClick={() => handleSetCoverImage(index)}
                                                            >
                                                                Usar capa
                                                            </Button>
                                                        )}
                                                    </Card>
                                                ))}
                                            </SimpleGrid>
                                        )}
                                    </Box>

                                    <SimpleGrid cols={{ base: 1, sm: 2 }} mt={4}>
                                        <Switch
                                            label="Exibir na Vitrine / Cardápio Online"
                                            description="Quando sua vitrine estiver habilitada, este produto aparece para seus clientes."
                                            checked={showInCatalog}
                                            onChange={(e) => {
                                                setShowInCatalog(e.currentTarget.checked);
                                                setIsDirty(true);
                                            }}
                                            color="emerald"
                                        />
                                        <Switch
                                            label="Destaque na Vitrine"
                                            description="Prioriza este item na seção Mais Pedidos do Momento."
                                            checked={isFeatured}
                                            onChange={(e) => {
                                                setIsFeatured(e.currentTarget.checked);
                                                setIsDirty(true);
                                            }}
                                            color="yellow"
                                            disabled={!showInCatalog}
                                        />
                                    </SimpleGrid>
                                    <Divider my="xs" />
                                    <Text fw={600} size="xs" c="dimmed">% Taxas, Lucro & Rendimento da Receita</Text>
                                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
                                        <NumberInput
                                            label="Custos Fixos e Variáveis (%)"
                                            description="Percentual único para impostos, água, luz, gás e custos fixos"
                                            placeholder="30"
                                            min={0}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            inputMode="decimal"
                                            value={fixedVariableCostsPct}
                                            onChange={(val) => {
                                                setFixedVariableCostsPct(val);
                                                setIsDirty(true);
                                            }}
                                        />
                                        <NumberInput
                                            label="Lucro Geral (%)"
                                            description="Markup sobre custo com impostos (ex.: 100% dobra o custo)"
                                            placeholder="100"
                                            min={0}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            inputMode="decimal"
                                            value={profitPct}
                                            onChange={(val) => {
                                                setProfitPct(val);
                                                setIsDirty(true);
                                            }}
                                        />
                                        <NumberInput
                                            label="Rendimento (unid./porções)"
                                            description="Divide o valor sugerido por unidade (ex.: 1 bolo ou 50 doces)"
                                            placeholder="1"
                                            min={1}
                                            allowDecimal={false}
                                            inputMode="numeric"
                                            value={yieldQty}
                                            onChange={(val) => {
                                                setYieldQty(val);
                                                setIsDirty(true);
                                            }}
                                        />
                                        <NumberInput
                                            label="Taxa Cartão Prevista (%)"
                                            placeholder="0"
                                            min={0}
                                            max={99.99}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            inputMode="decimal"
                                            value={cardFeePct}
                                            onChange={(val) => {
                                                setCardFeePct(val);
                                                setIsDirty(true);
                                            }}
                                        />
                                        <NumberInput
                                            label="Taxa Plataforma / iFood (%)"
                                            placeholder="0"
                                            min={0}
                                            max={99.99}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            inputMode="decimal"
                                            value={platformFeePct}
                                            onChange={(val) => {
                                                setPlatformFeePct(val);
                                                setIsDirty(true);
                                            }}
                                        />
                                    </SimpleGrid>
                                </Stack>
                            </Card>

                            <Card withBorder radius="md" p="lg">
                                <Group justify="space-between" mb="md" wrap="wrap" gap="sm">
                                    <Text fw={700} size="sm">2. Ingredientes (Custo)</Text>
                                    <Button
                                        size="xs"
                                        variant="light"
                                        color="emerald"
                                        leftSection={<Plus size={15} />}
                                        onClick={openIngredientModal}
                                    >
                                        Adicionar Ingrediente
                                    </Button>
                                </Group>

                                {selectedIngredients.length === 0 ? (
                                    <Stack align="center" py="md" gap="xs">
                                        <Text size="xs" c="dimmed" ta="center">
                                            Adicione ingredientes para calcular o custo base desta receita.
                                        </Text>
                                    </Stack>
                                ) : (
                                    <>
                                        {/* Desktop Ingredients Table */}
                                        <Box visibleFrom="sm">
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
                                                            ? (prod.price / prod.packageQuantity) * toNumeric(ing.quantity)
                                                            : 0;
                                                        return (
                                                            <Table.Tr key={ing.productId}>
                                                                <Table.Td>{prod?.name || `Ingrediente #${ing.productId}`}</Table.Td>
                                                                <Table.Td>
                                                                    <Group gap={6} wrap="nowrap">
                                                                        <NumberInput
                                                                            size="xs"
                                                                            w={95}
                                                                            min={0}
                                                                            placeholder="0"
                                                                            decimalSeparator=","
                                                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                                            inputMode="decimal"
                                                                            value={ing.quantity}
                                                                            onChange={(val) => {
                                                                                setSelectedIngredients((prev) =>
                                                                                    prev.map((i) =>
                                                                                        i.productId === ing.productId
                                                                                            ? { ...i, quantity: val }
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
                                        </Box>

                                        {/* Mobile Ingredients Cards (delete always visible, no horizontal scroll) */}
                                        <Stack hiddenFrom="sm" gap="xs">
                                            {selectedIngredients.map((ing) => {
                                                const prod = products.find((p) => p.id === ing.productId);
                                                const unit = prod?.unit || 'g';
                                                const cost = prod && prod.packageQuantity > 0
                                                    ? (prod.price / prod.packageQuantity) * toNumeric(ing.quantity)
                                                    : 0;
                                                return (
                                                    <Card key={ing.productId} withBorder radius="md" p="xs">
                                                        <Group justify="space-between" wrap="nowrap" mb={6}>
                                                            <Text fw={600} size="sm" truncate>
                                                                {prod?.name || `Ingrediente #${ing.productId}`}
                                                            </Text>
                                                            <ActionIcon
                                                                variant="light"
                                                                color="red"
                                                                size="md"
                                                                aria-label="Remover ingrediente"
                                                                onClick={() => {
                                                                    setSelectedIngredients((prev) =>
                                                                        prev.filter((i) => i.productId !== ing.productId)
                                                                    );
                                                                    setIsDirty(true);
                                                                }}
                                                            >
                                                                <Trash2 size={15} />
                                                            </ActionIcon>
                                                        </Group>
                                                        <Group justify="space-between" align="center">
                                                            <Group gap={6} wrap="nowrap">
                                                                <NumberInput
                                                                    size="xs"
                                                                    w={105}
                                                                    min={0}
                                                                    placeholder="0"
                                                                    decimalSeparator=","
                                                                    allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                                    inputMode="decimal"
                                                                    value={ing.quantity}
                                                                    onChange={(val) => {
                                                                        setSelectedIngredients((prev) =>
                                                                            prev.map((i) =>
                                                                                i.productId === ing.productId
                                                                                    ? { ...i, quantity: val }
                                                                                    : i
                                                                            )
                                                                        );
                                                                        setIsDirty(true);
                                                                    }}
                                                                />
                                                                <Text size="xs" c="dimmed">{unit}</Text>
                                                            </Group>
                                                            <Text fw={700} size="sm" c="emerald.7">
                                                                {formatCurrency(cost)}
                                                            </Text>
                                                        </Group>
                                                    </Card>
                                                );
                                            })}
                                        </Stack>
                                    </>
                                )}
                                <Divider my="md" />
                                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                                    <Box
                                        p="sm"
                                        style={{
                                            borderRadius: 8,
                                            backgroundColor: '#f8fafc',
                                            border: '1px solid #e2e8f0',
                                        }}
                                    >
                                        <Text size="xs" fw={700} c="dimmed">PESO APROXIMADO DA RECEITA</Text>
                                        <Text size="sm" fw={700} mt={2}>
                                            {formatApproxWeight(approxWeightGrams)}
                                        </Text>
                                        <Text size="11px" c="dimmed" mt={2}>
                                            Soma automática (g, kg, ml, l — itens em &quot;un&quot; não entram)
                                        </Text>
                                    </Box>
                                    <Box
                                        p="sm"
                                        style={{
                                            borderRadius: 8,
                                            backgroundColor: '#ecfdf5',
                                            border: '1px solid #a7f3d0',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <Text size="xs" fw={700} c="dimmed">CUSTO BASE TOTAL</Text>
                                        <Text size="md" fw={700} c="emerald.7" mt={2}>
                                            {formatCurrency(baseCost)}
                                        </Text>
                                    </Box>
                                </SimpleGrid>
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
                                    <Text fw={700} size="sm">Precificação (Markup)</Text>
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
                                    {yieldNum > 1 && (
                                        <Group justify="space-between">
                                            <Text size="xs" c="dimmed">Custo Unitário (÷ {yieldNum})</Text>
                                            <Text size="xs" fw={600}>{formatCurrency(unitCostWithTaxes)}</Text>
                                        </Group>
                                    )}

                                    <Divider my={4} />
                                    <Text size="xs" fw={700} c="dimmed">
                                        2. PREÇOS SUGERIDOS (LUCRO {profitPctNum}%{yieldNum > 1 ? ` · ÷ ${yieldNum}` : ''})
                                    </Text>

                                    {(directInvalid || platformInvalid) && (
                                        <Alert color="yellow" p="xs" icon={<AlertTriangle size={14} />}>
                                            <Text size="xs">
                                                A taxa de cartão ou plataforma atingiu ou superou 100%. Ajuste o percentual.
                                            </Text>
                                        </Alert>
                                    )}

                                    <Box className="info-box-green">
                                        <Group justify="space-between" mb={4}>
                                            <Box>
                                                <Text size="xs" fw={600}>Venda Direta (Cartão {cardFeeNum}%)</Text>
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
                                                    Plataforma / iFood ({platformFeeNum}%)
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
                                            label={yieldNum > 1 ? 'PREÇO FINAL UNITÁRIO (R$)' : 'PREÇO FINAL (R$)'}
                                            placeholder="0,00"
                                            decimalScale={2}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            inputMode="decimal"
                                            min={0}
                                            value={finalPriceInput}
                                            onChange={(val) => {
                                                setFinalPriceInput(val);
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
                                        <Text size="xs" c="gray.4">Peso Aproximado</Text>
                                        <Text fw={700} size="md">{formatApproxWeight(approxWeightGrams)}</Text>
                                    </Box>
                                </Group>
                            </Box>
                        </Stack>
                    </Grid.Col>
                </Grid>

                {/* Sticky bottom action bar (always reachable while scrolling) */}
                <Box className="form-sticky-bar">
                    <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
                        <Box>
                            <Text size="xs" c="dimmed">Preço Final</Text>
                            <Text fw={700} size="md" c="emerald.7">{formatCurrency(activeFinalPrice)}</Text>
                        </Box>
                        <Group gap="xs" wrap="nowrap">
                            <Button
                                variant="default"
                                size="sm"
                                onClick={handleRequestCloseForm}
                                disabled={saving}
                            >
                                Cancelar
                            </Button>
                            <Button
                                size="sm"
                                leftSection={<Save size={16} />}
                                onClick={handleSaveRecipe}
                                loading={saving}
                                disabled={uploadingImages}
                            >
                                {editingRecipeId ? 'Salvar' : 'Salvar Receita'}
                            </Button>
                        </Group>
                    </Group>
                </Box>

                {/* Modal Adicionar Ingrediente (Mobile-Friendly) */}
                <Modal
                    opened={ingredientModalOpen}
                    onClose={() => setIngredientModalOpen(false)}
                    title="Adicionar Ingrediente"
                    centered
                    size="md"
                    lockScroll
                    closeOnClickOutside={false}
                    closeOnEscape={false}
                    withCloseButton={false}
                >
                    <Stack gap="md">
                        <TextInput
                            placeholder="Buscar ingrediente..."
                            leftSection={<Search size={16} />}
                            value={ingredientSearch}
                            onChange={(e) => setIngredientSearch(e.currentTarget.value)}
                        />

                        {availableProductsForModal.length === 0 ? (
                            <Text size="sm" c="dimmed" ta="center" py="md">
                                {products.length === selectedIngredients.length
                                    ? 'Todos os ingredientes cadastrados já foram adicionados.'
                                    : 'Nenhum ingrediente encontrado.'}
                            </Text>
                        ) : (
                            <Stack gap={6}>
                                <Group justify="space-between" align="center">
                                    <Text size="xs" c="dimmed">
                                        {availableProductsForModal.length} ingrediente(s) disponível(is)
                                    </Text>
                                    {availableProductsForModal.length > 3 && (
                                        <Badge size="xs" variant="light" color="gray">
                                            Role para ver mais ↕
                                        </Badge>
                                    )}
                                </Group>
                                <Box className="modal-scroll-list">
                                    <Stack gap="xs">
                                        {availableProductsForModal.map((prod) => {
                                            const isSelected = pickingProduct?.id === prod.id;
                                            return (
                                                <Card
                                                    key={prod.id}
                                                    withBorder
                                                    radius="md"
                                                    p="xs"
                                                    style={{
                                                        cursor: 'pointer',
                                                        borderColor: isSelected ? '#059669' : undefined,
                                                        backgroundColor: isSelected ? '#ecfdf5' : '#ffffff',
                                                    }}
                                                    onClick={() => {
                                                        setPickingProduct(prod);
                                                        setPickingQty('');
                                                    }}
                                                >
                                                    <Group justify="space-between" wrap="nowrap">
                                                        <Box style={{ minWidth: 0 }}>
                                                            <Text fw={600} size="sm" truncate>{prod.name}</Text>
                                                            <Text size="xs" c="dimmed">
                                                                {prod.packageQuantity} {prod.unit || 'g'} • {formatCurrency(prod.price)}
                                                            </Text>
                                                        </Box>
                                                        {isSelected && <Check size={16} color="#059669" />}
                                                    </Group>
                                                </Card>
                                            );
                                        })}
                                    </Stack>
                                </Box>
                            </Stack>
                        )}

                        {pickingProduct && (
                            <Card withBorder radius="md" p="sm" bg="#f8fafc">
                                <Stack gap="xs">
                                    <Text size="xs" fw={700} c="emerald.8">
                                        Selecionado: {pickingProduct.name}
                                    </Text>
                                    <Group align="flex-end" wrap="nowrap" gap="sm">
                                        <NumberInput
                                            label={`Quantidade (${pickingProduct.unit || 'g'})`}
                                            placeholder="Ex: 100"
                                            min={0}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            inputMode="decimal"
                                            style={{ flex: 1 }}
                                            value={pickingQty}
                                            onChange={setPickingQty}
                                        />
                                        <Box style={{ textAlign: 'right', minWidth: 80 }}>
                                            <Text size="xs" c="dimmed">Custo</Text>
                                            <Text fw={700} size="sm" c="emerald.7">
                                                {formatCurrency(pickingCostPreview)}
                                            </Text>
                                        </Box>
                                    </Group>
                                    <Button
                                        fullWidth
                                        leftSection={<Plus size={15} />}
                                        onClick={handleConfirmAddIngredient}
                                        disabled={toNumeric(pickingQty) <= 0}
                                    >
                                        Adicionar à Receita
                                    </Button>
                                </Stack>
                            </Card>
                        )}

                        <Group justify="flex-end">
                            <Button variant="default" size="xs" onClick={() => setIngredientModalOpen(false)}>
                                Concluir
                            </Button>
                        </Group>
                    </Stack>
                </Modal>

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
                <Group gap="xs">
                    <Tooltip label="Configurações de Receitas">
                        <ActionIcon
                            variant="default"
                            size="lg"
                            aria-label="Configurações de Receitas"
                            onClick={() => setRecipeConfigOpen(true)}
                        >
                            <SettingsIcon size={18} />
                        </ActionIcon>
                    </Tooltip>
                    <Button leftSection={<Plus size={16} />} onClick={openCreateForm}>
                        Nova Receita
                    </Button>
                </Group>
            </Group>

            {/* Barra de filtros */}
            <Card withBorder radius="md" p="md">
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
                        const recipeGallery =
                            recipe.images && recipe.images.length > 0
                                ? [...recipe.images]
                                      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
                                      .map((img) => img.url)
                                      .filter(Boolean)
                                : recipe.imageUrl
                                    ? [recipe.imageUrl]
                                    : [];

                        return (
                            <Card
                                key={recipe.id}
                                withBorder
                                radius="md"
                                p="lg"
                                className="ml-card"
                                style={{ cursor: 'pointer', overflow: 'hidden' }}
                                onClick={() => setSelectedRecipe(recipe)}
                            >
                                {recipeGallery.length > 0 && (
                                    <Card.Section mb="md">
                                        <CardImageCarousel
                                            images={recipeGallery}
                                            alt={recipe.name}
                                            height={165}
                                        />
                                    </Card.Section>
                                )}
                                <Group justify="space-between" align="flex-start" mb="xs" wrap="nowrap">
                                    <Box style={{ minWidth: 0 }}>
                                        <Text fw={700} size="md" truncate>{recipe.name}</Text>
                                        <Group gap={6} mt={2}>
                                            <Text size="xs" c="dimmed">Ficha Técnica #{recipe.id}</Text>
                                            {recipe.category && (
                                                <Badge size="xs" variant="light" color="gray">
                                                    {recipe.category}
                                                </Badge>
                                            )}
                                        </Group>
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
                        {(() => {
                            const detailGallery =
                                selectedRecipe.images && selectedRecipe.images.length > 0
                                    ? [...selectedRecipe.images]
                                          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
                                          .map((img) => img.url)
                                          .filter(Boolean)
                                    : selectedRecipe.imageUrl
                                        ? [selectedRecipe.imageUrl]
                                        : [];

                            if (detailGallery.length === 0) return null;
                            return (
                                <Box style={{ borderRadius: 12, overflow: 'hidden' }}>
                                    <CardImageCarousel
                                        images={detailGallery}
                                        alt={selectedRecipe.name}
                                        height={210}
                                    />
                                </Box>
                            );
                        })()}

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
                                <Stack gap={6}>
                                    {selectedRecipe.ingredients.map((ing) => (
                                        <Group key={ing.productId} justify="space-between" wrap="nowrap">
                                            <Box style={{ minWidth: 0 }}>
                                                <Text size="sm" truncate>{ing.productName || `Produto #${ing.productId}`}</Text>
                                                <Text size="xs" c="dimmed">{ing.quantity} {ing.unit || 'g'}</Text>
                                            </Box>
                                            <Text size="sm" fw={600}>{formatCurrency(ing.cost || 0)}</Text>
                                        </Group>
                                    ))}
                                </Stack>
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

            {/* Modal Configurações de Receitas */}
            <Modal
                opened={recipeConfigOpen}
                onClose={() => setRecipeConfigOpen(false)}
                title="Configurações de Receitas"
                centered
                size="md"
                closeOnClickOutside={false}
                closeOnEscape={false}
                withCloseButton={false}
            >
                <Stack gap="md">
                    <Box>
                        <Text fw={700} size="sm" mb={4}>
                            Quando o preço de um ingrediente mudar:
                        </Text>
                        <Text size="xs" c="dimmed" mb="sm">
                            Escolha como o custo das receitas existentes deve reagir quando você atualizar o valor de compra de um insumo.
                        </Text>

                        <Radio.Group
                            value={settings.autoRecalculateRecipeCost ? 'auto' : 'manual'}
                            onChange={handleToggleAutoRecalc}
                        >
                            <Stack gap="xs">
                                <Card
                                    withBorder
                                    radius="md"
                                    p="sm"
                                    style={{
                                        cursor: updatingAutoRecalc ? 'wait' : 'pointer',
                                        borderColor: !settings.autoRecalculateRecipeCost ? '#059669' : undefined,
                                        backgroundColor: !settings.autoRecalculateRecipeCost ? '#ecfdf5' : undefined,
                                    }}
                                    onClick={() => !updatingAutoRecalc && handleToggleAutoRecalc('manual')}
                                >
                                    <Radio
                                        value="manual"
                                        disabled={updatingAutoRecalc}
                                        label="Manter custo congelado e avisar"
                                        description="Mantém o custo salvo na receita e exibe um alerta de insumo atualizado para você revisar manualmente."
                                    />
                                </Card>

                                <Card
                                    withBorder
                                    radius="md"
                                    p="sm"
                                    style={{
                                        cursor: updatingAutoRecalc ? 'wait' : 'pointer',
                                        borderColor: settings.autoRecalculateRecipeCost ? '#059669' : undefined,
                                        backgroundColor: settings.autoRecalculateRecipeCost ? '#ecfdf5' : undefined,
                                    }}
                                    onClick={() => !updatingAutoRecalc && handleToggleAutoRecalc('auto')}
                                >
                                    <Radio
                                        value="auto"
                                        disabled={updatingAutoRecalc}
                                        label="Recalcular custos automaticamente"
                                        description="Atualiza automaticamente o custo e os preços sugeridos das receitas afetadas (inclusive as que estiverem com aviso), preservando o Preço Final manual."
                                    />
                                </Card>
                            </Stack>
                        </Radio.Group>
                    </Box>

                    <Group justify="flex-end" mt="xs">
                        <Button
                            onClick={() => setRecipeConfigOpen(false)}
                            loading={updatingAutoRecalc}
                        >
                            Fechar
                        </Button>
                    </Group>
                </Stack>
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
