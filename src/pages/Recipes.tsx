import { useState, useEffect, useMemo } from 'react';
import {
    Button, Card, SimpleGrid, Group, Stack, Text, Title, Box, Badge,
    Modal, TextInput, NumberInput, Textarea, Grid, Divider, Table, SegmentedControl,
    ActionIcon, FileInput, Image, Loader, Alert, Tooltip, Radio, Switch,
    Center, Checkbox, Paper, Collapse
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    Plus, ChevronLeft, Save, Trash2, Upload, Pencil, Copy, Search,
    AlertTriangle, RefreshCw, X, Check, Settings as SettingsIcon, Star,
    ChefHat, Eye, EyeOff, Flame, FolderPlus, Package, Weight, CheckSquare, History,
    ChevronDown, ChevronUp, ExternalLink, LayoutGrid, List, ArrowLeft
} from 'lucide-react';
import { api, type Product, type Recipe, type RecipeImage, type RecipePriceHistoryItem, type StoreCategory, type GlobalSettings } from '../services/api';
import { getCategoryIconByKey } from '../constants/categoryIcons';
import { CardImageCarousel } from '../components/CardImageCarousel';
import { CategoryFormModal } from '../components/CategoryFormModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { ResponsiveSelect } from '../components/ResponsiveSelect';
import { formatCurrency, toNumeric, DECIMAL_SEPARATORS, handleDecimalPaste } from '../utils/format';
import { useRegisterUnsavedChanges } from '../contexts/unsavedChangesDef';

function formatRecipeWeight(grams?: number): string | null {
    if (!grams || grams <= 0) return null;
    if (grams >= 1000) {
        return `${(grams / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg`;
    }
    return `${Math.round(grams).toLocaleString('pt-BR')} g`;
}

interface SelectedIngredient {
    productId: number;
    quantity: number | string;
}

interface SelectedSubRecipe {
    subRecipeId: number;
    factor: number | string;
}

function wouldCreateCycleUI(
    candidateSubId: number,
    parentRecipeId: number | null,
    allRecipes: Recipe[],
): boolean {
    if (!parentRecipeId) return false;
    if (candidateSubId === parentRecipeId) return true;

    const byId = new Map<number, Recipe>();
    for (const r of allRecipes) byId.set(r.id, r);

    const visited = new Set<number>();
    const queue: number[] = [candidateSubId];
    while (queue.length > 0) {
        const current = queue.shift()!;
        if (current === parentRecipeId) return true;
        if (visited.has(current)) continue;
        visited.add(current);
        const rec = byId.get(current);
        for (const sr of rec?.subRecipes || []) {
            if (!visited.has(sr.subRecipeId)) queue.push(sr.subRecipeId);
        }
    }
    return false;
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
    const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
    const [catalogStatusFilter, setCatalogStatusFilter] = useState<string>('all');
    const [minPriceFilter, setMinPriceFilter] = useState<number | string>('');
    const [maxPriceFilter, setMaxPriceFilter] = useState<number | string>('');
    const [onlyOutdatedFilter, setOnlyOutdatedFilter] = useState(false);
    const [sortBy, setSortBy] = useState<string>('recent');
    const [viewMode, setViewMode] = useState<'cards' | 'list'>(() => {
        try {
            const saved = localStorage.getItem('preciffica_recipes_view_mode');
            return saved === 'list' ? 'list' : 'cards';
        } catch {
            return 'cards';
        }
    });
    const handleViewModeChange = (val: string) => {
        const next = val === 'list' ? 'list' : 'cards';
        setViewMode(next);
        try {
            localStorage.setItem('preciffica_recipes_view_mode', next);
        } catch {
            // ignore
        }
    };
    const [categoryModalOpen, setCategoryModalOpen] = useState(false);

    // View mode: catalog | form (create or edit)
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRecipeId, setEditingRecipeId] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

    useRegisterUnsavedChanges('recipes-form', isFormOpen && isDirty);

    // Add Ingredient Modal (mobile-friendly)
    const [ingredientModalOpen, setIngredientModalOpen] = useState(false);
    const [ingredientSearch, setIngredientSearch] = useState('');
    const [pickingProduct, setPickingProduct] = useState<Product | null>(null);
    const [pickingSubRecipe, setPickingSubRecipe] = useState<Recipe | null>(null);
    const [pickingQty, setPickingQty] = useState<number | string>('');

    // Detail modal & delete confirm
    const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
    const [recipeNavStack, setRecipeNavStack] = useState<Recipe[]>([]);
    const [expandedSubRecipeIds, setExpandedSubRecipeIds] = useState<number[]>([]);

    const openDetailsModal = (recipe: Recipe) => {
        setRecipeNavStack([]);
        setExpandedSubRecipeIds([]);
        setSelectedRecipe(recipe);
    };

    const navigateToRecipe = (target: Recipe) => {
        if (selectedRecipe) {
            setRecipeNavStack((prev) => [...prev, selectedRecipe]);
        }
        setExpandedSubRecipeIds([]);
        setSelectedRecipe(target);
    };

    const navigateBackRecipe = () => {
        setRecipeNavStack((prev) => {
            if (prev.length === 0) return prev;
            const last = prev[prev.length - 1];
            setExpandedSubRecipeIds([]);
            setSelectedRecipe(last);
            return prev.slice(0, -1);
        });
    };
    const [recipeHistory, setRecipeHistory] = useState<RecipePriceHistoryItem[]>([]);
    const [loadingRecipeHistory, setLoadingRecipeHistory] = useState(false);
    const [deleteRecipeId, setDeleteRecipeId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [togglingVisibilityIds, setTogglingVisibilityIds] = useState<number[]>([]);
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedRecipeIds, setSelectedRecipeIds] = useState<number[]>([]);
    const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
    const [bulkDeleting, setBulkDeleting] = useState(false);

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
    const [isSubRecipe, setIsSubRecipe] = useState<boolean>(false);
    const [uploadingImages, setUploadingImages] = useState(false);
    const [imageError, setImageError] = useState('');
    const [selectedIngredients, setSelectedIngredients] = useState<SelectedIngredient[]>([]);
    const [selectedSubRecipes, setSelectedSubRecipes] = useState<SelectedSubRecipe[]>([]);

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (!selectedRecipe) {
            setRecipeHistory([]);
            return;
        }
        let cancelled = false;
        setLoadingRecipeHistory(true);
        api.getRecipeHistory(selectedRecipe.id)
            .then((res) => {
                if (!cancelled && res.isSuccess && res.data) {
                    setRecipeHistory(res.data);
                }
            })
            .catch(() => {
                if (!cancelled) setRecipeHistory([]);
            })
            .finally(() => {
                if (!cancelled) setLoadingRecipeHistory(false);
            });
        return () => {
            cancelled = true;
        };
    }, [selectedRecipe]);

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
        setIsSubRecipe(false);
        setUploadingImages(false);
        setImageError('');
        setSelectedIngredients([]);
        setSelectedSubRecipes([]);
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
        setIsSubRecipe(recipe.isSubRecipe ?? false);
        setUploadingImages(false);
        setImageError('');
        setSelectedIngredients(
            (recipe.ingredients || []).map((i) => ({
                productId: i.productId,
                quantity: i.quantity,
            }))
        );
        setSelectedSubRecipes(
            (recipe.subRecipes || []).map((sr) => ({
                subRecipeId: sr.subRecipeId,
                factor: sr.factor,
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
        setIsSubRecipe(recipe.isSubRecipe ?? false);
        setUploadingImages(false);
        setImageError('');
        setSelectedIngredients(
            (recipe.ingredients || []).map((i) => ({
                productId: i.productId,
                quantity: i.quantity,
            }))
        );
        setSelectedSubRecipes(
            (recipe.subRecipes || []).map((sr) => ({
                subRecipeId: sr.subRecipeId,
                factor: sr.factor,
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
    const directIngredientsCost = selectedIngredients.reduce((acc, ing) => {
        const prod = products.find((p) => p.id === ing.productId);
        if (!prod || prod.packageQuantity <= 0) return acc;
        return acc + (prod.price / prod.packageQuantity) * toNumeric(ing.quantity);
    }, 0);

    const subRecipesCost = selectedSubRecipes.reduce((acc, sr) => {
        const sub = recipes.find((r) => r.id === sr.subRecipeId);
        const factor = toNumeric(sr.factor);
        if (!sub || factor <= 0) return acc;
        return acc + sub.cost * factor;
    }, 0);

    const baseCost = directIngredientsCost + subRecipesCost;

    // Automatic approximate recipe weight in grams (direct ingredients + sub-recipes)
    const directWeightGrams = selectedIngredients.reduce((acc, ing) => {
        const prod = products.find((p) => p.id === ing.productId);
        const qty = toNumeric(ing.quantity);
        if (!prod || qty <= 0) return acc;
        const unit = (prod.unit || 'g').trim().toLowerCase();
        if (unit === 'g' || unit === 'ml') return acc + qty;
        if (unit === 'kg' || unit === 'l') return acc + qty * 1000;
        if (unit === 'un' && prod.unitWeightGrams && prod.unitWeightGrams > 0) {
            return acc + qty * prod.unitWeightGrams;
        }
        return acc;
    }, 0);

    const subRecipesWeightGrams = selectedSubRecipes.reduce((acc, sr) => {
        const sub = recipes.find((r) => r.id === sr.subRecipeId);
        const factor = toNumeric(sr.factor);
        if (!sub || factor <= 0 || !sub.finalWeight || sub.finalWeight <= 0) return acc;
        return acc + sub.finalWeight * factor;
    }, 0);

    const approxWeightGrams = directWeightGrams + subRecipesWeightGrams;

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

    const categorySelectOptions = useMemo(() => {
        const seen = new Set<string>();
        const options: { value: string; label: string }[] = [];
        for (const cat of storeCategories) {
            const nameTrimmed = cat.name.trim();
            if (nameTrimmed && !seen.has(nameTrimmed.toLowerCase())) {
                seen.add(nameTrimmed.toLowerCase());
                options.push({ value: nameTrimmed, label: nameTrimmed });
            }
        }
        const currentTrimmed = category.trim();
        if (currentTrimmed && !seen.has(currentTrimmed.toLowerCase())) {
            options.push({ value: currentTrimmed, label: `${currentTrimmed} (sem cadastro)` });
        }
        return options;
    }, [storeCategories, category]);

    const categoryMap = useMemo(() => {
        const map = new Map<string, StoreCategory>();
        for (const cat of storeCategories) {
            const key = cat.name.trim().toLowerCase();
            if (key) map.set(key, cat);
        }
        return map;
    }, [storeCategories]);

    const availableProductsForModal = useMemo(() => {
        const q = ingredientSearch.trim().toLowerCase();
        return products
            .filter((p) => !selectedIngredients.some((i) => i.productId === p.id))
            .filter((p) => !q || p.name.toLowerCase().includes(q));
    }, [products, selectedIngredients, ingredientSearch]);

    const availableSubRecipesForModal = useMemo(() => {
        const q = ingredientSearch.trim().toLowerCase();
        return recipes
            .filter((r) => r.isSubRecipe === true)
            .filter((r) => !selectedSubRecipes.some((sr) => sr.subRecipeId === r.id))
            .filter((r) => !wouldCreateCycleUI(r.id, editingRecipeId, recipes))
            .filter((r) => !q || r.name.toLowerCase().includes(q));
    }, [recipes, selectedSubRecipes, editingRecipeId, ingredientSearch]);

    const openIngredientModal = () => {
        setIngredientSearch('');
        setPickingProduct(null);
        setPickingSubRecipe(null);
        setPickingQty('');
        setIngredientModalOpen(true);
    };

    const handleConfirmAddIngredient = () => {
        const qtyVal = toNumeric(pickingQty);
        if (qtyVal <= 0) {
            notifications.show({
                title: 'Atenção',
                message: 'Informe uma quantidade maior que zero.',
                color: 'yellow',
            });
            return;
        }
        if (pickingProduct) {
            setSelectedIngredients((prev) => [
                ...prev,
                { productId: pickingProduct.id, quantity: qtyVal },
            ]);
            notifications.show({
                title: 'Ingrediente adicionado',
                message: `${pickingProduct.name} (${qtyVal} ${pickingProduct.unit || 'g'}) incluído na receita.`,
                color: 'emerald',
                autoClose: 2500,
            });
        } else if (pickingSubRecipe) {
            setSelectedSubRecipes((prev) => [
                ...prev,
                { subRecipeId: pickingSubRecipe.id, factor: qtyVal },
            ]);
            notifications.show({
                title: 'Sub-receita adicionada',
                message: `${pickingSubRecipe.name} (${qtyVal}x) incluída na receita.`,
                color: 'emerald',
                autoClose: 2500,
            });
        } else {
            return;
        }
        setIsDirty(true);
        setPickingProduct(null);
        setPickingSubRecipe(null);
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
            isSubRecipe,
            ingredients: selectedIngredients
                .map((i) => ({ productId: i.productId, quantity: toNumeric(i.quantity) }))
                .filter((i) => i.quantity > 0),
            subRecipes: selectedSubRecipes
                .map((sr) => ({ subRecipeId: sr.subRecipeId, factor: toNumeric(sr.factor) }))
                .filter((sr) => sr.factor > 0),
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
            const res = await api.deleteRecipe(deleteRecipeId);
            if (!res.isSuccess) {
                throw new Error(res.message || 'Não foi possível excluir esta receita.');
            }
            setDeleteRecipeId(null);
            setSelectedRecipe(null);
            notifications.show({ title: 'Sucesso', message: 'Receita excluída com sucesso.', color: 'emerald' });
            await loadData();
        } catch (error) {
            console.error('Error deleting recipe:', error);
            setDeleteRecipeId(null);
            notifications.show({
                title: 'Não foi possível excluir',
                message: error instanceof Error ? error.message : 'Erro ao excluir receita.',
                color: 'red',
                autoClose: 6000,
            });
        } finally {
            setDeleting(false);
        }
    };

    const toggleSelectRecipe = (id: number) => {
        setSelectedRecipeIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleBulkDeleteRecipes = async () => {
        if (selectedRecipeIds.length === 0) return;
        setBulkDeleting(true);
        try {
            const res = await api.bulkDeleteRecipes(selectedRecipeIds);
            if (!res.isSuccess || !res.data) {
                throw new Error(res.message || 'Erro ao excluir receitas selecionadas.');
            }
            const { deletedCount, skippedItems } = res.data;
            if (selectedRecipe && !skippedItems.some((s) => s.id === selectedRecipe.id) && selectedRecipeIds.includes(selectedRecipe.id)) {
                setSelectedRecipe(null);
            }
            setBulkDeleteConfirmOpen(false);
            setSelectedRecipeIds([]);
            setSelectionMode(false);
            await loadData();

            if (skippedItems.length === 0) {
                notifications.show({
                    title: 'Exclusão concluída',
                    message: `${deletedCount} receita(s) excluída(s) com sucesso.`,
                    color: 'emerald',
                });
            } else {
                const details = skippedItems
                    .slice(0, 4)
                    .map((s) => `${s.name} (${s.reason})`)
                    .join(' · ');
                const suffix = skippedItems.length > 4 ? ` e mais ${skippedItems.length - 4}` : '';
                notifications.show({
                    title: `${deletedCount} excluída(s) · ${skippedItems.length} mantida(s)`,
                    message: `Não puderam ser excluídas: ${details}${suffix}`,
                    color: deletedCount > 0 ? 'yellow' : 'red',
                    autoClose: 8000,
                });
            }
        } catch (err) {
            setBulkDeleteConfirmOpen(false);
            notifications.show({
                title: 'Não foi possível excluir',
                message: err instanceof Error ? err.message : 'Erro ao excluir receitas em massa.',
                color: 'red',
                autoClose: 6000,
            });
        } finally {
            setBulkDeleting(false);
        }
    };

    const handleToggleCatalogVisibility = async (recipe: Recipe) => {
        if (togglingVisibilityIds.includes(recipe.id)) return;
        const previousShow = recipe.showInCatalog !== false;
        const nextShow = !previousShow;

        setTogglingVisibilityIds((prev) => [...prev, recipe.id]);
        setRecipes((prev) =>
            prev.map((r) => (r.id === recipe.id ? { ...r, showInCatalog: nextShow } : r))
        );
        setSelectedRecipe((prev) =>
            prev && prev.id === recipe.id ? { ...prev, showInCatalog: nextShow } : prev
        );

        try {
            const res = await api.updateRecipeCatalogVisibility(recipe.id, nextShow);
            if (!res.isSuccess) {
                throw new Error(res.message || 'Não foi possível alterar a visibilidade na vitrine.');
            }
            notifications.show({
                title: nextShow ? 'Exibida na vitrine' : 'Ocultada da vitrine',
                message: nextShow
                    ? `"${recipe.name}" agora aparece na sua vitrine online.`
                    : `"${recipe.name}" foi ocultada da sua vitrine online.`,
                color: nextShow ? 'emerald' : 'gray',
            });
        } catch (err) {
            setRecipes((prev) =>
                prev.map((r) => (r.id === recipe.id ? { ...r, showInCatalog: previousShow } : r))
            );
            setSelectedRecipe((prev) =>
                prev && prev.id === recipe.id ? { ...prev, showInCatalog: previousShow } : prev
            );
            notifications.show({
                title: 'Erro',
                message:
                    err instanceof Error
                        ? err.message
                        : 'Não foi possível atualizar a visibilidade na vitrine.',
                color: 'red',
            });
        } finally {
            setTogglingVisibilityIds((prev) => prev.filter((id) => id !== recipe.id));
        }
    };

    const outdatedCount = useMemo(
        () =>
            recipes.filter(
                (r) => !settings.autoRecalculateRecipeCost && Boolean(r.hasOutdatedIngredientCost)
            ).length,
        [recipes, settings.autoRecalculateRecipeCost]
    );

    const filterCategoryNames = useMemo(() => {
        const seen = new Set<string>();
        const list: { key: string; label: string; storeCat?: StoreCategory }[] = [];
        for (const cat of storeCategories) {
            const key = cat.name.trim().toLowerCase();
            if (key && !seen.has(key)) {
                seen.add(key);
                list.push({ key, label: cat.name.trim(), storeCat: cat });
            }
        }
        for (const rec of recipes) {
            const nameTrimmed = rec.category?.trim();
            const key = nameTrimmed?.toLowerCase();
            if (key && nameTrimmed && !seen.has(key)) {
                seen.add(key);
                list.push({ key, label: nameTrimmed });
            }
        }
        return list;
    }, [storeCategories, recipes]);

    const hasUncategorizedRecipes = useMemo(
        () => recipes.some((r) => !r.category || !r.category.trim()),
        [recipes]
    );

    const hasActiveFilters =
        Boolean(search.trim()) ||
        categoryFilter !== 'ALL' ||
        catalogStatusFilter !== 'all' ||
        minPriceFilter !== '' ||
        maxPriceFilter !== '' ||
        onlyOutdatedFilter ||
        sortBy !== 'recent';

    const clearFilters = () => {
        setSearch('');
        setCategoryFilter('ALL');
        setCatalogStatusFilter('all');
        setMinPriceFilter('');
        setMaxPriceFilter('');
        setOnlyOutdatedFilter(false);
        setSortBy('recent');
    };

    const filteredRecipes = useMemo(() => {
        const query = search.trim().toLowerCase();
        const minPrice = minPriceFilter === '' ? null : toNumeric(minPriceFilter);
        const maxPrice = maxPriceFilter === '' ? null : toNumeric(maxPriceFilter);

        const list = recipes.filter((r) => {
            if (query) {
                const matchName = r.name.toLowerCase().includes(query);
                const matchCat = (r.category || '').toLowerCase().includes(query);
                const matchDesc = (r.description || '').toLowerCase().includes(query);
                if (!matchName && !matchCat && !matchDesc) return false;
            }

            if (categoryFilter === 'NONE') {
                if (r.category && r.category.trim()) return false;
            } else if (categoryFilter !== 'ALL') {
                if ((r.category || '').trim().toLowerCase() !== categoryFilter) return false;
            }

            if (catalogStatusFilter === 'visible' && r.showInCatalog === false) return false;
            if (catalogStatusFilter === 'hidden' && r.showInCatalog !== false) return false;
            if (catalogStatusFilter === 'featured' && !r.isFeatured) return false;

            const sellPrice = r.finalPrice || r.suggestedPrice || r.cost || 0;
            if (minPrice !== null && sellPrice < minPrice) return false;
            if (maxPrice !== null && sellPrice > maxPrice) return false;

            if (onlyOutdatedFilter && (!r.hasOutdatedIngredientCost || settings.autoRecalculateRecipeCost)) {
                return false;
            }

            return true;
        });

        return [...list].sort((a, b) => {
            const priceA = a.finalPrice || a.suggestedPrice || a.cost || 0;
            const priceB = b.finalPrice || b.suggestedPrice || b.cost || 0;
            const unitCostA = (a.cost || 0) / (a.yield && a.yield > 0 ? a.yield : 1);
            const unitCostB = (b.cost || 0) / (b.yield && b.yield > 0 ? b.yield : 1);
            const marginA = priceA > 0 ? ((priceA - unitCostA) / priceA) * 100 : 0;
            const marginB = priceB > 0 ? ((priceB - unitCostB) / priceB) * 100 : 0;

            if (sortBy === 'recent') return b.id - a.id;
            if (sortBy === 'best_sellers') {
                const diffSold = (b.totalSold || 0) - (a.totalSold || 0);
                if (diffSold !== 0) return diffSold;
                return a.name.localeCompare(b.name, 'pt-BR');
            }
            if (sortBy === 'price_desc') return priceB - priceA;
            if (sortBy === 'price_asc') return priceA - priceB;
            if (sortBy === 'margin_desc') return marginB - marginA;
            if (sortBy === 'margin_asc') return marginA - marginB;
            if (sortBy === 'cost_desc') return (b.cost || 0) - (a.cost || 0);
            if (sortBy === 'cost_asc') return (a.cost || 0) - (b.cost || 0);
            return a.name.localeCompare(b.name, 'pt-BR');
        });
    }, [
        recipes,
        search,
        categoryFilter,
        catalogStatusFilter,
        minPriceFilter,
        maxPriceFilter,
        onlyOutdatedFilter,
        settings.autoRecalculateRecipeCost,
        sortBy,
    ]);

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
        const pickingCostPreview = pickingProduct && pickingProduct.packageQuantity > 0
            ? (pickingProduct.price / pickingProduct.packageQuantity) * toNumeric(pickingQty)
            : pickingSubRecipe
                ? pickingSubRecipe.cost * toNumeric(pickingQty)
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
                                        {!isSubRecipe && (
                                        <Box style={{ minWidth: 0 }}>
                                            <Group align="flex-end" gap="xs" wrap="wrap">
                                                <ResponsiveSelect
                                                    label="Categoria (para Vitrine)"
                                                    modalTitle="Selecionar Categoria"
                                                    placeholder={
                                                        categorySelectOptions.length === 0
                                                            ? 'Nenhuma categoria'
                                                            : 'Selecione...'
                                                    }
                                                    clearable
                                                    data={categorySelectOptions}
                                                    value={category || null}
                                                    onChange={(val) => {
                                                        setCategory(val || '');
                                                        setIsDirty(true);
                                                    }}
                                                    style={{ flex: 1, minWidth: 160 }}
                                                />
                                                <Button
                                                    type="button"
                                                    variant="light"
                                                    color="emerald"
                                                    leftSection={<FolderPlus size={15} />}
                                                    onClick={() => setCategoryModalOpen(true)}
                                                    style={{ flexShrink: 0 }}
                                                >
                                                    Nova
                                                </Button>
                                            </Group>
                                            <Text size="xs" c="dimmed" mt={4}>
                                                Use suas categorias da Vitrine ou crie uma nova agora.
                                            </Text>
                                        </Box>
                                        )}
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

                                    <Switch
                                        label="Pode ser usada como ingrediente em outras receitas"
                                        description="Habilita esta receita como sub-receita reutilizável na composição de outras fichas técnicas."
                                        checked={isSubRecipe}
                                        onChange={(e) => {
                                            const checked = e.currentTarget.checked;
                                            setIsSubRecipe(checked);
                                            if (checked) {
                                                setShowInCatalog(false);
                                                setIsFeatured(false);
                                            }
                                            setIsDirty(true);
                                        }}
                                        color="violet"
                                    />
                                    {!isSubRecipe && (
                                        <>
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
                                            max={10000}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            onPaste={handleDecimalPaste}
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
                                            max={10000}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            onPaste={handleDecimalPaste}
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
                                            max={1000000}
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
                                            onPaste={handleDecimalPaste}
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
                                            onPaste={handleDecimalPaste}
                                            inputMode="decimal"
                                            value={platformFeePct}
                                            onChange={(val) => {
                                                setPlatformFeePct(val);
                                                setIsDirty(true);
                                            }}
                                        />
                                            </SimpleGrid>
                                        </>
                                    )}
                                </Stack>
                            </Card>

                            <Card withBorder radius="md" p="lg">
                                <Group justify="space-between" mb="md" wrap="wrap" gap="sm">
                                    <Text fw={700} size="sm">2. Ingredientes e Sub-receitas (Custo)</Text>
                                    <Button
                                        size="xs"
                                        variant="light"
                                        color="emerald"
                                        leftSection={<Plus size={15} />}
                                        onClick={openIngredientModal}
                                    >
                                        Adicionar Componente
                                    </Button>
                                </Group>

                                {selectedIngredients.length === 0 && selectedSubRecipes.length === 0 ? (
                                    <Stack align="center" py="md" gap="xs">
                                        <Text size="xs" c="dimmed" ta="center">
                                            Adicione ingredientes ou sub-receitas para calcular o custo base desta receita.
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
                                                    {selectedSubRecipes.map((sr) => {
                                                        const sub = recipes.find((r) => r.id === sr.subRecipeId);
                                                        const factorVal = toNumeric(sr.factor);
                                                        const subCost = sub ? sub.cost * factorVal : 0;
                                                        return (
                                                            <Table.Tr key={`sub-${sr.subRecipeId}`}>
                                                                <Table.Td>
                                                                    <Group gap={6} wrap="nowrap">
                                                                        <Badge size="xs" variant="light" color="violet" style={{ flexShrink: 0 }}>
                                                                            Sub-receita
                                                                        </Badge>
                                                                        <Text size="sm" fw={500} truncate>
                                                                            {sub?.name || `Sub-receita #${sr.subRecipeId}`}
                                                                        </Text>
                                                                    </Group>
                                                                </Table.Td>
                                                                <Table.Td>
                                                                    <Group gap={6} wrap="nowrap">
                                                                        <NumberInput
                                                                            size="xs"
                                                                            w={95}
                                                                            min={0.01}
                                                                            max={1000000}
                                                                            decimalScale={3}
                                                                            placeholder="1"
                                                                            decimalSeparator=","
                                                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                                            onPaste={handleDecimalPaste}
                                                                            inputMode="decimal"
                                                                            value={sr.factor}
                                                                            onChange={(val) => {
                                                                                setSelectedSubRecipes((prev) =>
                                                                                    prev.map((item) =>
                                                                                        item.subRecipeId === sr.subRecipeId
                                                                                            ? { ...item, factor: val }
                                                                                            : item
                                                                                    )
                                                                                );
                                                                                setIsDirty(true);
                                                                            }}
                                                                        />
                                                                        <Text size="xs" c="dimmed">x</Text>
                                                                    </Group>
                                                                </Table.Td>
                                                                <Table.Td>{formatCurrency(subCost)}</Table.Td>
                                                                <Table.Td>
                                                                    <ActionIcon
                                                                        variant="subtle"
                                                                        color="red"
                                                                        aria-label="Remover sub-receita"
                                                                        onClick={() => {
                                                                            setSelectedSubRecipes((prev) =>
                                                                                prev.filter((item) => item.subRecipeId !== sr.subRecipeId)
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
                                            {selectedSubRecipes.map((sr) => {
                                                const sub = recipes.find((r) => r.id === sr.subRecipeId);
                                                const factorVal = toNumeric(sr.factor);
                                                const subCost = sub ? sub.cost * factorVal : 0;
                                                return (
                                                    <Card key={`sub-${sr.subRecipeId}`} withBorder radius="md" p="xs" bg="#faf5ff">
                                                        <Group justify="space-between" wrap="nowrap" mb={6}>
                                                            <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
                                                                <Badge size="xs" variant="light" color="violet" style={{ flexShrink: 0 }}>
                                                                    Sub-receita
                                                                </Badge>
                                                                <Text fw={600} size="sm" truncate>
                                                                    {sub?.name || `Sub-receita #${sr.subRecipeId}`}
                                                                </Text>
                                                            </Group>
                                                            <ActionIcon
                                                                variant="light"
                                                                color="red"
                                                                size="md"
                                                                aria-label="Remover sub-receita"
                                                                onClick={() => {
                                                                    setSelectedSubRecipes((prev) =>
                                                                        prev.filter((item) => item.subRecipeId !== sr.subRecipeId)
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
                                                                    min={0.01}
                                                                    max={1000000}
                                                                    decimalScale={3}
                                                                    placeholder="1"
                                                                    decimalSeparator=","
                                                                    allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                                    onPaste={handleDecimalPaste}
                                                                    inputMode="decimal"
                                                                    value={sr.factor}
                                                                    onChange={(val) => {
                                                                        setSelectedSubRecipes((prev) =>
                                                                            prev.map((item) =>
                                                                                item.subRecipeId === sr.subRecipeId
                                                                                    ? { ...item, factor: val }
                                                                                    : item
                                                                            )
                                                                        );
                                                                        setIsDirty(true);
                                                                    }}
                                                                />
                                                                <Text size="xs" c="dimmed">x (fator)</Text>
                                                            </Group>
                                                            <Text fw={700} size="sm" c="violet.7">
                                                                {formatCurrency(subCost)}
                                                            </Text>
                                                        </Group>
                                                    </Card>
                                                );
                                            })}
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
                                    {!isSubRecipe && (
                                        <>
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
                                        </>
                                    )}
                                </Stack>
                            </Card>

                            <Box className="card-dark">
                                <Text size="xs" fw={700} c="gray.4" mb="xs">INDICADORES</Text>
                                <Group justify="space-between">
                                    {!isSubRecipe && (
                                        <Box>
                                            <Text size="xs" c="gray.4">Preço por Kg</Text>
                                            <Text fw={700} size="lg" c="emerald.4">{formatCurrency(pricePerKg)}</Text>
                                        </Box>
                                    )}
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
                            <Text size="xs" c="dimmed">{isSubRecipe ? 'Custo Total da Sub-receita' : 'Preço Final'}</Text>
                            <Text fw={700} size="md" c="emerald.7">{formatCurrency(isSubRecipe ? baseCost : activeFinalPrice)}</Text>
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
                    title="Adicionar Componente à Receita"
                    centered
                    size="md"
                    lockScroll
                    closeOnClickOutside={false}
                    closeOnEscape={false}
                    withCloseButton={false}
                >
                    <Stack gap="md">
                        <TextInput
                            placeholder="Buscar ingrediente ou sub-receita..."
                            leftSection={<Search size={16} />}
                            value={ingredientSearch}
                            onChange={(e) => setIngredientSearch(e.currentTarget.value)}
                        />

                        {availableProductsForModal.length === 0 && availableSubRecipesForModal.length === 0 ? (
                            <Text size="sm" c="dimmed" ta="center" py="md">
                                Nenhum ingrediente ou sub-receita elegível encontrado.
                            </Text>
                        ) : (
                            <Stack gap={6}>
                                <Group justify="space-between" align="center">
                                    <Text size="xs" c="dimmed">
                                        {availableSubRecipesForModal.length} sub-receita(s) · {availableProductsForModal.length} ingrediente(s)
                                    </Text>
                                    {(availableProductsForModal.length + availableSubRecipesForModal.length) > 3 && (
                                        <Badge size="xs" variant="light" color="gray">
                                            Role para ver mais ↕
                                        </Badge>
                                    )}
                                </Group>
                                <Box className="modal-scroll-list">
                                    <Stack gap="xs">
                                        {availableSubRecipesForModal.map((sub) => {
                                            const isSelected = pickingSubRecipe?.id === sub.id;
                                            return (
                                                <Card
                                                    key={`sub-${sub.id}`}
                                                    withBorder
                                                    radius="md"
                                                    p="xs"
                                                    style={{
                                                        cursor: 'pointer',
                                                        borderColor: isSelected ? '#7c3aed' : undefined,
                                                        backgroundColor: isSelected ? '#f5f3ff' : '#ffffff',
                                                    }}
                                                    onClick={() => {
                                                        setPickingSubRecipe(sub);
                                                        setPickingProduct(null);
                                                        setPickingQty('1');
                                                    }}
                                                >
                                                    <Group justify="space-between" wrap="nowrap">
                                                        <Box style={{ minWidth: 0 }}>
                                                            <Group gap={6} wrap="nowrap">
                                                                <Badge size="xs" variant="light" color="violet" style={{ flexShrink: 0 }}>
                                                                    Sub-receita
                                                                </Badge>
                                                                <Text fw={600} size="sm" truncate>{sub.name}</Text>
                                                            </Group>
                                                            <Text size="xs" c="dimmed">
                                                                Custo base: {formatCurrency(sub.cost)}
                                                                {sub.finalWeight ? ` • ${formatRecipeWeight(sub.finalWeight)}` : ''}
                                                            </Text>
                                                        </Box>
                                                        {isSelected && <Check size={16} color="#7c3aed" />}
                                                    </Group>
                                                </Card>
                                            );
                                        })}
                                        {availableProductsForModal.map((prod) => {
                                            const isSelected = pickingProduct?.id === prod.id;
                                            return (
                                                <Card
                                                    key={`prod-${prod.id}`}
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
                                                        setPickingSubRecipe(null);
                                                        setPickingQty('');
                                                    }}
                                                >
                                                    <Group justify="space-between" wrap="nowrap">
                                                        <Box style={{ minWidth: 0 }}>
                                                            <Group gap={6} wrap="nowrap">
                                                                <Badge size="xs" variant="light" color="emerald" style={{ flexShrink: 0 }}>
                                                                    Ingrediente
                                                                </Badge>
                                                                <Text fw={600} size="sm" truncate>{prod.name}</Text>
                                                            </Group>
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

                        {(pickingProduct || pickingSubRecipe) && (
                            <Card withBorder radius="md" p="sm" bg="#f8fafc">
                                <Stack gap="xs">
                                    <Text size="xs" fw={700} c={pickingSubRecipe ? 'violet.8' : 'emerald.8'}>
                                        Selecionado: {pickingProduct ? pickingProduct.name : pickingSubRecipe?.name}
                                    </Text>
                                    <Group align="flex-end" wrap="nowrap" gap="sm">
                                        <NumberInput
                                            label={
                                                pickingSubRecipe
                                                    ? 'Fator / Porção (ex.: 0,5x, 1x, 2x)'
                                                    : `Quantidade (${pickingProduct?.unit || 'g'})`
                                            }
                                            placeholder={pickingSubRecipe ? 'Ex: 0,5' : 'Ex: 100'}
                                            min={0.001}
                                            max={1000000}
                                            decimalScale={3}
                                            decimalSeparator=","
                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                            onPaste={handleDecimalPaste}
                                            inputMode="decimal"
                                            style={{ flex: 1 }}
                                            value={pickingQty}
                                            onChange={setPickingQty}
                                        />
                                        <Box style={{ textAlign: 'right', minWidth: 80 }}>
                                            <Text size="xs" c="dimmed">Custo</Text>
                                            <Text fw={700} size="sm" c={pickingSubRecipe ? 'violet.7' : 'emerald.7'}>
                                                {formatCurrency(pickingCostPreview)}
                                            </Text>
                                        </Box>
                                    </Group>
                                    <Button
                                        fullWidth
                                        color={pickingSubRecipe ? 'violet' : 'emerald'}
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

                <CategoryFormModal
                    opened={categoryModalOpen}
                    onClose={() => setCategoryModalOpen(false)}
                    nextSortOrder={storeCategories.length}
                    onSaved={(saved) => {
                        setStoreCategories((prev) => {
                            const exists = prev.some((c) => c.id === saved.id);
                            return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved];
                        });
                        setCategory(saved.name);
                        setIsDirty(true);
                    }}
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
                <Group gap="xs" wrap="wrap">
                    {recipes.length > 0 && (
                        <Button
                            variant={selectionMode ? 'filled' : 'default'}
                            color={selectionMode ? 'gray' : undefined}
                            leftSection={selectionMode ? <X size={15} /> : <CheckSquare size={15} />}
                            onClick={() => {
                                setSelectionMode((prev) => !prev);
                                setSelectedRecipeIds([]);
                            }}
                        >
                            {selectionMode ? 'Cancelar seleção' : 'Selecionar'}
                        </Button>
                    )}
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

            {selectionMode && (
                <Card withBorder radius="md" p="sm">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Group gap="sm" wrap="wrap">
                            <Checkbox
                                size="sm"
                                color="emerald"
                                label={`Selecionar tudo (${filteredRecipes.length})`}
                                checked={
                                    filteredRecipes.length > 0 &&
                                    filteredRecipes.every((r) => selectedRecipeIds.includes(r.id))
                                }
                                indeterminate={
                                    selectedRecipeIds.length > 0 &&
                                    !filteredRecipes.every((r) => selectedRecipeIds.includes(r.id))
                                }
                                onChange={(e) =>
                                    setSelectedRecipeIds(
                                        e.currentTarget.checked ? filteredRecipes.map((r) => r.id) : []
                                    )
                                }
                            />
                            <Badge color="emerald" variant="light" size="md">
                                {selectedRecipeIds.length} selecionada(s)
                            </Badge>
                            {selectedRecipeIds.length > 0 && (
                                <Button
                                    size="compact-xs"
                                    variant="subtle"
                                    color="gray"
                                    onClick={() => setSelectedRecipeIds([])}
                                >
                                    Limpar seleção
                                </Button>
                            )}
                        </Group>
                        <Button
                            size="xs"
                            color="red"
                            disabled={selectedRecipeIds.length === 0}
                            leftSection={<Trash2 size={14} />}
                            onClick={() => setBulkDeleteConfirmOpen(true)}
                        >
                            Excluir selecionadas ({selectedRecipeIds.length})
                        </Button>
                    </Group>
                </Card>
            )}

            {/* Barra avançada de filtros e ordenação */}
            <Card withBorder radius="md" p="md">
                <Stack gap="sm">
                    <Group gap="sm" wrap="wrap">
                        <TextInput
                            placeholder="Buscar receita por nome, categoria ou descrição..."
                            leftSection={<Search size={16} />}
                            value={search}
                            onChange={(e) => setSearch(e.currentTarget.value)}
                            w={{ base: '100%', sm: 'auto' }}
                            style={{ flex: 1, minWidth: 200 }}
                            rightSection={
                                search ? (
                                    <ActionIcon
                                        size="xs"
                                        variant="subtle"
                                        color="gray"
                                        aria-label="Limpar busca"
                                        onClick={() => setSearch('')}
                                    >
                                        <X size={13} />
                                    </ActionIcon>
                                ) : null
                            }
                        />
                        <ResponsiveSelect
                            w={{ base: '100%', sm: 185 }}
                            modalTitle="Filtrar por Status na Vitrine"
                            value={catalogStatusFilter}
                            onChange={(val) => setCatalogStatusFilter(val || 'all')}
                            data={[
                                { value: 'all', label: 'Vitrine: Todas' },
                                { value: 'visible', label: 'Na vitrine' },
                                { value: 'hidden', label: 'Ocultas da vitrine' },
                                { value: 'featured', label: 'Apenas destaques' },
                            ]}
                        />
                        <ResponsiveSelect
                            w={{ base: '100%', sm: 205 }}
                            modalTitle="Ordenar Receitas"
                            value={sortBy}
                            onChange={(val) => setSortBy(val || 'recent')}
                            data={[
                                { value: 'recent', label: 'Mais recentes' },
                                { value: 'best_sellers', label: 'Mais vendidas' },
                                { value: 'name', label: 'Nome (A–Z)' },
                                { value: 'price_desc', label: 'Maior preço' },
                                { value: 'price_asc', label: 'Menor preço' },
                                { value: 'margin_desc', label: 'Maior margem' },
                                { value: 'margin_asc', label: 'Menor margem' },
                                { value: 'cost_desc', label: 'Maior custo' },
                                { value: 'cost_asc', label: 'Menor custo' },
                            ]}
                        />
                        <SegmentedControl
                            size="sm"
                            value={viewMode}
                            onChange={handleViewModeChange}
                            data={[
                                {
                                    value: 'cards',
                                    label: (
                                        <Group gap={5} wrap="nowrap">
                                            <LayoutGrid size={14} />
                                            <span>Cards</span>
                                        </Group>
                                    ),
                                },
                                {
                                    value: 'list',
                                    label: (
                                        <Group gap={5} wrap="nowrap">
                                            <List size={14} />
                                            <span>Lista</span>
                                        </Group>
                                    ),
                                },
                            ]}
                        />
                    </Group>

                    {/* Chips de filtro por categoria */}
                    {(filterCategoryNames.length > 0 || hasUncategorizedRecipes) && (
                        <Group gap={6} wrap="wrap">
                            <Button
                                size="compact-xs"
                                radius="xl"
                                variant={categoryFilter === 'ALL' ? 'filled' : 'light'}
                                color={categoryFilter === 'ALL' ? 'emerald' : 'gray'}
                                onClick={() => setCategoryFilter('ALL')}
                            >
                                Todas ({recipes.length})
                            </Button>
                            {filterCategoryNames.map((cat) => {
                                const active = categoryFilter === cat.key;
                                const iconOpt = getCategoryIconByKey(cat.storeCat?.iconKey, 'tag');
                                const CatIcon = iconOpt.icon;
                                return (
                                    <Button
                                        key={cat.key}
                                        size="compact-xs"
                                        radius="xl"
                                        variant={active ? 'filled' : 'light'}
                                        color={active ? 'emerald' : 'gray'}
                                        style={{ maxWidth: '100%' }}
                                        styles={{ label: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }}
                                        leftSection={
                                            cat.storeCat?.imageUrl ? (
                                                <img
                                                    src={cat.storeCat.imageUrl}
                                                    alt={cat.label}
                                                    style={{ width: 14, height: 14, objectFit: 'contain' }}
                                                />
                                            ) : (
                                                <CatIcon size={13} color={active ? '#ffffff' : iconOpt.color} />
                                            )
                                        }
                                        onClick={() => setCategoryFilter(active ? 'ALL' : cat.key)}
                                    >
                                        {cat.label}
                                    </Button>
                                );
                            })}
                            {hasUncategorizedRecipes && (
                                <Button
                                    size="compact-xs"
                                    radius="xl"
                                    variant={categoryFilter === 'NONE' ? 'filled' : 'light'}
                                    color={categoryFilter === 'NONE' ? 'emerald' : 'gray'}
                                    onClick={() => setCategoryFilter(categoryFilter === 'NONE' ? 'ALL' : 'NONE')}
                                >
                                    Sem categoria
                                </Button>
                            )}
                        </Group>
                    )}

                    {/* Faixa de preço, custo desatualizado & resumo */}
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Group gap="xs" wrap="wrap" align="center">
                            <NumberInput
                                size="xs"
                                w={118}
                                min={0}
                                placeholder="Preço mín."
                                prefix="R$ "
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                value={minPriceFilter}
                                onChange={setMinPriceFilter}
                            />
                            <Text size="xs" c="dimmed">até</Text>
                            <NumberInput
                                size="xs"
                                w={118}
                                min={0}
                                placeholder="Preço máx."
                                prefix="R$ "
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                value={maxPriceFilter}
                                onChange={setMaxPriceFilter}
                            />
                            {outdatedCount > 0 && (
                                <Button
                                    size="compact-xs"
                                    radius="xl"
                                    variant={onlyOutdatedFilter ? 'filled' : 'light'}
                                    color="yellow"
                                    leftSection={<AlertTriangle size={12} />}
                                    onClick={() => setOnlyOutdatedFilter((v) => !v)}
                                >
                                    Custo desatualizado ({outdatedCount})
                                </Button>
                            )}
                        </Group>

                        <Group gap="xs" wrap="nowrap">
                            <Text size="xs" c="dimmed">
                                Mostrando <strong>{filteredRecipes.length}</strong> de {recipes.length}
                            </Text>
                            {hasActiveFilters && (
                                <Button
                                    size="compact-xs"
                                    variant="subtle"
                                    color="gray"
                                    onClick={clearFilters}
                                >
                                    Limpar filtros
                                </Button>
                            )}
                        </Group>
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
                    <Stack align="center" gap="xs">
                        <Text ta="center" c="dimmed">
                            Nenhuma receita encontrada com os filtros selecionados.
                        </Text>
                        {hasActiveFilters && (
                            <Button size="xs" variant="light" color="emerald" onClick={clearFilters}>
                                Limpar filtros
                            </Button>
                        )}
                    </Stack>
                </Card>
            ) : viewMode === 'list' ? (
                <Card withBorder radius="md" p="md">
                    <Table.ScrollContainer minWidth={680}>
                        <Table highlightOnHover verticalSpacing="sm">
                            <Table.Thead>
                                <Table.Tr>
                                    {selectionMode && (
                                        <Table.Th w={40}>
                                            <Checkbox
                                                size="xs"
                                                aria-label="Selecionar todas"
                                                checked={
                                                    filteredRecipes.length > 0 &&
                                                    filteredRecipes.every((r) => selectedRecipeIds.includes(r.id))
                                                }
                                                indeterminate={
                                                    selectedRecipeIds.length > 0 &&
                                                    !filteredRecipes.every((r) => selectedRecipeIds.includes(r.id))
                                                }
                                                onChange={(e) =>
                                                    setSelectedRecipeIds(
                                                        e.currentTarget.checked ? filteredRecipes.map((r) => r.id) : []
                                                    )
                                                }
                                            />
                                        </Table.Th>
                                    )}
                                    <Table.Th>Receita</Table.Th>
                                    <Table.Th>Tipo / Vitrine</Table.Th>
                                    <Table.Th>Custo Total</Table.Th>
                                    <Table.Th>Preço Final</Table.Th>
                                    <Table.Th>Margem</Table.Th>
                                    <Table.Th style={{ textAlign: 'right' }}>Ações</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {filteredRecipes.map((recipe) => {
                                    const sellPrice = recipe.finalPrice || recipe.suggestedPrice || recipe.cost || 0;
                                    const unitCost = (recipe.cost || 0) / (recipe.yield && recipe.yield > 0 ? recipe.yield : 1);
                                    const unitProfit = sellPrice - unitCost;
                                    const margin = sellPrice > 0 ? Math.round((unitProfit / sellPrice) * 100) : 0;
                                    const marginColor = margin >= 45 ? 'emerald.7' : margin >= 25 ? 'yellow.8' : 'red.6';
                                    const thumbUrl =
                                        recipe.images && recipe.images.length > 0
                                            ? [...recipe.images].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))[0]?.url
                                            : recipe.imageUrl;
                                    return (
                                        <Table.Tr
                                            key={recipe.id}
                                            style={{ cursor: 'pointer' }}
                                            onClick={() => {
                                                if (selectionMode) {
                                                    toggleSelectRecipe(recipe.id);
                                                    return;
                                                }
                                                openDetailsModal(recipe);
                                            }}
                                        >
                                            {selectionMode && (
                                                <Table.Td onClick={(e) => e.stopPropagation()}>
                                                    <Checkbox
                                                        size="xs"
                                                        aria-label={`Selecionar ${recipe.name}`}
                                                        checked={selectedRecipeIds.includes(recipe.id)}
                                                        onChange={() => toggleSelectRecipe(recipe.id)}
                                                    />
                                                </Table.Td>
                                            )}
                                            <Table.Td>
                                                <Group gap="sm" wrap="nowrap">
                                                    {thumbUrl ? (
                                                        <Image
                                                            src={thumbUrl}
                                                            alt={recipe.name}
                                                            w={38}
                                                            h={38}
                                                            radius="md"
                                                            fit="cover"
                                                            style={{ flexShrink: 0 }}
                                                        />
                                                    ) : (
                                                        <Center
                                                            w={38}
                                                            h={38}
                                                            style={{
                                                                borderRadius: 8,
                                                                backgroundColor: recipe.isSubRecipe ? '#f5f3ff' : '#ecfdf5',
                                                                color: recipe.isSubRecipe ? '#7c3aed' : '#059669',
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            <ChefHat size={17} />
                                                        </Center>
                                                    )}
                                                    <Box style={{ minWidth: 0, maxWidth: 260 }}>
                                                        <Text fw={700} size="sm" truncate title={recipe.name}>
                                                            {recipe.name}
                                                        </Text>
                                                        <Text size="xs" c="dimmed" truncate>
                                                            #{recipe.id}{recipe.category && !recipe.isSubRecipe ? ` · ${recipe.category}` : ''}
                                                        </Text>
                                                    </Box>
                                                </Group>
                                            </Table.Td>
                                            <Table.Td>
                                                {recipe.isSubRecipe ? (
                                                    <Badge color="violet" variant="light" size="sm">
                                                        Sub-receita
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        color={recipe.showInCatalog !== false ? 'emerald' : 'gray'}
                                                        variant="light"
                                                        size="sm"
                                                    >
                                                        {recipe.showInCatalog !== false ? 'Vitrine' : 'Oculta'}
                                                    </Badge>
                                                )}
                                            </Table.Td>
                                            <Table.Td>
                                                <Text fw={600} size="sm">
                                                    {formatCurrency(recipe.cost || 0)}
                                                </Text>
                                            </Table.Td>
                                            <Table.Td>
                                                {recipe.isSubRecipe ? (
                                                    <Text size="xs" c="dimmed">—</Text>
                                                ) : (
                                                    <Text fw={800} size="sm" c="emerald.7">
                                                        {formatCurrency(sellPrice)}
                                                    </Text>
                                                )}
                                            </Table.Td>
                                            <Table.Td>
                                                {recipe.isSubRecipe ? (
                                                    <Text size="xs" c="dimmed">—</Text>
                                                ) : (
                                                    <Text fw={700} size="sm" c={marginColor}>
                                                        {margin}%
                                                    </Text>
                                                )}
                                            </Table.Td>
                                            <Table.Td onClick={(e) => e.stopPropagation()}>
                                                <Group justify="flex-end" gap={4} wrap="nowrap">
                                                    <Tooltip label="Duplicar receita">
                                                        <ActionIcon
                                                            variant="light"
                                                            color="gray"
                                                            size="md"
                                                            aria-label="Duplicar receita"
                                                            onClick={() => openDuplicateForm(recipe)}
                                                        >
                                                            <Copy size={15} />
                                                        </ActionIcon>
                                                    </Tooltip>
                                                    <Tooltip label="Editar receita">
                                                        <ActionIcon
                                                            variant="light"
                                                            color="blue"
                                                            size="md"
                                                            aria-label="Editar receita"
                                                            onClick={() => openEditForm(recipe)}
                                                        >
                                                            <Pencil size={15} />
                                                        </ActionIcon>
                                                    </Tooltip>
                                                    <Tooltip label="Excluir receita">
                                                        <ActionIcon
                                                            variant="light"
                                                            color="red"
                                                            size="md"
                                                            aria-label="Excluir receita"
                                                            onClick={() => setDeleteRecipeId(recipe.id)}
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
                </Card>
            ) : (
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                    {filteredRecipes.map((recipe) => {
                        const sellPrice = recipe.finalPrice || recipe.suggestedPrice || recipe.cost || 0;
                        const unitCost = (recipe.cost || 0) / (recipe.yield && recipe.yield > 0 ? recipe.yield : 1);
                        const unitProfit = sellPrice - unitCost;
                        const margin = sellPrice > 0 ? Math.round((unitProfit / sellPrice) * 100) : 0;
                        const marginColor = margin >= 45 ? 'emerald.7' : margin >= 25 ? 'yellow.8' : 'red.6';

                        const recipeGallery =
                            recipe.images && recipe.images.length > 0
                                ? [...recipe.images]
                                      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
                                      .map((img) => img.url)
                                      .filter(Boolean)
                                : recipe.imageUrl
                                    ? [recipe.imageUrl]
                                    : [];

                        const catKey = recipe.category?.trim().toLowerCase() || '';
                        const matchedCat = catKey ? categoryMap.get(catKey) : undefined;
                        const catIconOpt = getCategoryIconByKey(matchedCat?.iconKey, 'tag');
                        const CatIconComp = catIconOpt.icon;
                        const weightText = formatRecipeWeight(recipe.finalWeight);
                        const isOutdated = !settings.autoRecalculateRecipeCost && Boolean(recipe.hasOutdatedIngredientCost);

                        const isCardSelected = selectedRecipeIds.includes(recipe.id);

                        return (
                            <Card
                                key={recipe.id}
                                withBorder
                                radius={18}
                                p={0}
                                shadow="xs"
                                className="ml-card"
                                style={{
                                    cursor: 'pointer',
                                    overflow: 'hidden',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    backgroundColor: '#ffffff',
                                    borderColor: selectionMode && isCardSelected ? '#059669' : undefined,
                                    boxShadow:
                                        selectionMode && isCardSelected
                                            ? '0 0 0 2px #059669'
                                            : undefined,
                                }}
                                onClick={() => {
                                    if (selectionMode) {
                                        toggleSelectRecipe(recipe.id);
                                        return;
                                    }
                                    openDetailsModal(recipe);
                                }}
                            >
                                <Box>
                                    <CardImageCarousel
                                        images={recipeGallery}
                                        alt={recipe.name}
                                        height={recipeGallery.length > 0 ? 152 : 92}
                                        bgColor="#f1f5f9"
                                        fallbackIcon={
                                            <Group gap={6} c="#94a3b8">
                                                <ChefHat size={24} strokeWidth={1.5} />
                                                <Text fz={12} fw={600}>
                                                    Sem foto
                                                </Text>
                                            </Group>
                                        }
                                        topLeftSlot={
                                            <Group gap={5} wrap="nowrap">
                                                {selectionMode && (
                                                    <Box
                                                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                                                        style={{
                                                            backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                                            borderRadius: 6,
                                                            padding: 3,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.16)',
                                                        }}
                                                    >
                                                        <Checkbox
                                                            size="xs"
                                                            color="emerald"
                                                            aria-label={`Selecionar ${recipe.name}`}
                                                            checked={isCardSelected}
                                                            onChange={() => toggleSelectRecipe(recipe.id)}
                                                        />
                                                    </Box>
                                                )}
                                                {recipe.isSubRecipe ? (
                                                    <Badge
                                                        size="sm"
                                                        radius="xl"
                                                        style={{
                                                            backgroundColor: 'rgba(124, 58, 237, 0.92)',
                                                            color: '#ffffff',
                                                            fontWeight: 700,
                                                        }}
                                                    >
                                                        Sub-receita
                                                    </Badge>
                                                ) : (
                                                    <>
                                                        <Tooltip
                                                            label={
                                                                recipe.showInCatalog !== false
                                                                    ? 'Clique para ocultar da vitrine'
                                                                    : 'Clique para exibir na vitrine'
                                                            }
                                                        >
                                                            <Badge
                                                                component="button"
                                                                type="button"
                                                                size="sm"
                                                                radius="xl"
                                                                leftSection={
                                                                    togglingVisibilityIds.includes(recipe.id) ? (
                                                                        <Loader size={11} color="white" />
                                                                    ) : recipe.showInCatalog !== false ? (
                                                                        <Eye size={11} />
                                                                    ) : (
                                                                        <EyeOff size={11} />
                                                                    )
                                                                }
                                                                aria-label={
                                                                    recipe.showInCatalog !== false
                                                                        ? `Ocultar ${recipe.name} da vitrine`
                                                                        : `Exibir ${recipe.name} na vitrine`
                                                                }
                                                                onClick={(e: React.MouseEvent) => {
                                                                    e.stopPropagation();
                                                                    handleToggleCatalogVisibility(recipe);
                                                                }}
                                                                style={{
                                                                    border: 'none',
                                                                    cursor: togglingVisibilityIds.includes(recipe.id)
                                                                        ? 'wait'
                                                                        : 'pointer',
                                                                    backgroundColor:
                                                                        recipe.showInCatalog !== false
                                                                            ? 'rgba(5, 150, 105, 0.92)'
                                                                            : 'rgba(15, 23, 42, 0.74)',
                                                                    color: '#ffffff',
                                                                    backdropFilter: 'blur(4px)',
                                                                }}
                                                            >
                                                                {recipe.showInCatalog !== false ? 'Vitrine' : 'Oculta'}
                                                            </Badge>
                                                        </Tooltip>
                                                        {recipe.isFeatured && (
                                                            <Badge
                                                                size="sm"
                                                                radius="xl"
                                                                leftSection={<Star size={11} />}
                                                                style={{
                                                                    backgroundColor: 'rgba(234, 179, 8, 0.94)',
                                                                    color: '#1c1917',
                                                                    fontWeight: 800,
                                                                }}
                                                            >
                                                                Destaque
                                                            </Badge>
                                                        )}
                                                    </>
                                                )}
                                            </Group>
                                        }
                                        topRightSlot={
                                            <Group gap={6} wrap="nowrap">
                                                <Tooltip label="Duplicar receita">
                                                    <ActionIcon
                                                        size="md"
                                                        radius="xl"
                                                        variant="filled"
                                                        aria-label="Duplicar receita"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openDuplicateForm(recipe);
                                                        }}
                                                        style={{
                                                            backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                                            color: '#334155',
                                                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.14)',
                                                        }}
                                                    >
                                                        <Copy size={14} />
                                                    </ActionIcon>
                                                </Tooltip>
                                                <Tooltip label="Editar receita">
                                                    <ActionIcon
                                                        size="md"
                                                        radius="xl"
                                                        variant="filled"
                                                        aria-label="Editar receita"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openEditForm(recipe);
                                                        }}
                                                        style={{
                                                            backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                                            color: '#2563eb',
                                                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.14)',
                                                        }}
                                                    >
                                                        <Pencil size={14} />
                                                    </ActionIcon>
                                                </Tooltip>
                                                <Tooltip label="Excluir receita">
                                                    <ActionIcon
                                                        size="md"
                                                        radius="xl"
                                                        variant="filled"
                                                        aria-label="Excluir receita"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setDeleteRecipeId(recipe.id);
                                                        }}
                                                        style={{
                                                            backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                                            color: '#dc2626',
                                                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.14)',
                                                        }}
                                                    >
                                                        <Trash2 size={14} />
                                                    </ActionIcon>
                                                </Tooltip>
                                            </Group>
                                        }
                                        bottomLeftSlot={
                                            !recipe.isSubRecipe && (recipe.totalSold || 0) > 0 ? (
                                                <Badge
                                                    size="xs"
                                                    radius="xl"
                                                    leftSection={<Flame size={10} />}
                                                    style={{
                                                        backgroundColor: 'rgba(234, 88, 12, 0.92)',
                                                        color: '#ffffff',
                                                        fontWeight: 700,
                                                    }}
                                                >
                                                    {recipe.totalSold} vendidos
                                                </Badge>
                                            ) : undefined
                                        }
                                    />

                                    <Stack gap={6} p="sm" pb={8}>
                                        {/* Category & ID */}
                                        <Group justify="space-between" align="center" wrap="nowrap" gap={6}>
                                            <Group gap={5} wrap="nowrap" style={{ minWidth: 0 }}>
                                                {!recipe.isSubRecipe && (
                                                    matchedCat?.imageUrl ? (
                                                        <img
                                                            src={matchedCat.imageUrl}
                                                            alt={recipe.category || 'Categoria'}
                                                            style={{ width: 15, height: 15, objectFit: 'contain', flexShrink: 0 }}
                                                        />
                                                    ) : (
                                                        <CatIconComp
                                                            size={13}
                                                            color={recipe.category ? catIconOpt.color : '#94a3b8'}
                                                            style={{ flexShrink: 0 }}
                                                        />
                                                    )
                                                )}
                                                <Text
                                                    fz={11}
                                                    fw={700}
                                                    c={recipe.isSubRecipe ? 'violet.7' : recipe.category ? '#475569' : 'dimmed'}
                                                    tt="uppercase"
                                                    truncate
                                                >
                                                    {recipe.isSubRecipe ? 'Sub-receita base' : recipe.category || 'Sem categoria'}
                                                </Text>
                                            </Group>
                                            <Text fz={11} c="dimmed" fw={600} style={{ flexShrink: 0 }}>
                                                #{recipe.id}
                                            </Text>
                                        </Group>

                                        <Text fw={800} fz={15} lh={1.25} lineClamp={2}>
                                            {recipe.name}
                                        </Text>

                                        {isOutdated && (
                                            <Badge
                                                color="yellow"
                                                variant="light"
                                                size="xs"
                                                leftSection={<AlertTriangle size={11} />}
                                                w="fit-content"
                                            >
                                                Preço de insumo atualizado
                                            </Badge>
                                        )}

                                        <Group justify="space-between" align="center" mt={2} wrap="nowrap">
                                            <Box>
                                                <Text fz={20} fw={900} c={recipe.isSubRecipe ? 'violet.7' : 'emerald.7'} lh={1.1}>
                                                    {formatCurrency(recipe.isSubRecipe ? (recipe.cost || 0) : sellPrice)}
                                                </Text>
                                                {recipe.isSubRecipe ? (
                                                    <Text fz={11} c="dimmed">Custo de produção</Text>
                                                ) : (recipe.yield || 1) > 1 ? (
                                                    <Text fz={11} c="dimmed">
                                                        por unid. (rende {recipe.yield})
                                                    </Text>
                                                ) : null}
                                            </Box>
                                            {weightText && (
                                                <Badge
                                                    size="sm"
                                                    variant="light"
                                                    color="gray"
                                                    leftSection={<Weight size={12} />}
                                                >
                                                    {weightText}
                                                </Badge>
                                            )}
                                        </Group>
                                    </Stack>
                                </Box>

                                {!recipe.isSubRecipe && (
                                <Box px="sm" pb="sm" pt={4}>
                                    <Divider mb="xs" />
                                    <SimpleGrid cols={3} spacing={4}>
                                        <Box>
                                            <Text fz={10} c="dimmed" fw={600}>
                                                CUSTO TOTAL
                                            </Text>
                                            <Text fw={700} size="xs">
                                                {formatCurrency(recipe.cost || 0)}
                                            </Text>
                                        </Box>
                                        <Box style={{ textAlign: 'center' }}>
                                            <Text fz={10} c="dimmed" fw={600}>
                                                LUCRO / UN.
                                            </Text>
                                            <Text fw={700} size="xs" c={unitProfit >= 0 ? 'emerald.7' : 'red.6'}>
                                                {formatCurrency(unitProfit)}
                                            </Text>
                                        </Box>
                                        <Box style={{ textAlign: 'right' }}>
                                            <Text fz={10} c="dimmed" fw={600}>
                                                MARGEM
                                            </Text>
                                            <Text fw={800} size="xs" c={marginColor}>
                                                {margin}%
                                            </Text>
                                        </Box>
                                    </SimpleGrid>
                                </Box>
                                )}
                            </Card>
                        );
                    })}
                </SimpleGrid>
            )}

            {/* Modal Profissional de Detalhes da Ficha Técnica */}
            <Modal
                opened={!!selectedRecipe}
                onClose={() => {
                    setSelectedRecipe(null);
                    setRecipeNavStack([]);
                }}
                centered
                size="xl"
                radius={20}
                padding="lg"
                withCloseButton
                title={
                    selectedRecipe ? (
                        <Group gap="xs" wrap="wrap" align="center">
                            {(() => {
                                const catKey = selectedRecipe.category?.trim().toLowerCase() || '';
                                const matchedCat = catKey ? categoryMap.get(catKey) : undefined;
                                const catIconOpt = getCategoryIconByKey(matchedCat?.iconKey, 'tag');
                                const CatIconComp = catIconOpt.icon;
                                return (
                                    <Badge
                                        variant="light"
                                        color={selectedRecipe.category ? 'emerald' : 'gray'}
                                        radius="xl"
                                        leftSection={
                                            matchedCat?.imageUrl ? (
                                                <img
                                                    src={matchedCat.imageUrl}
                                                    alt={selectedRecipe.category || 'Categoria'}
                                                    style={{ width: 13, height: 13, objectFit: 'contain' }}
                                                />
                                            ) : (
                                                <CatIconComp size={12} color={catIconOpt.color} />
                                            )
                                        }
                                    >
                                        {selectedRecipe.category || 'Sem categoria'}
                                    </Badge>
                                );
                            })()}
                            <Badge variant="outline" color="gray" radius="xl" size="sm">
                                Ficha #{selectedRecipe.id}
                            </Badge>
                            {selectedRecipe.isSubRecipe ? (
                                <Badge variant="light" color="violet" radius="xl" size="sm">
                                    Sub-receita base
                                </Badge>
                            ) : (
                                <>
                                    <Badge
                                        variant="light"
                                        color={selectedRecipe.showInCatalog !== false ? 'emerald' : 'gray'}
                                        radius="xl"
                                        size="sm"
                                    >
                                        {selectedRecipe.showInCatalog !== false ? 'Na vitrine' : 'Oculta'}
                                    </Badge>
                                    {selectedRecipe.isFeatured && (
                                        <Badge variant="light" color="yellow" radius="xl" size="sm" leftSection={<Star size={11} />}>
                                            Destaque
                                        </Badge>
                                    )}
                                </>
                            )}
                            {(selectedRecipe.totalSold || 0) > 0 && (
                                <Badge variant="light" color="orange" radius="xl" size="sm" leftSection={<Flame size={11} />}>
                                    {selectedRecipe.totalSold} vendidos
                                </Badge>
                            )}
                        </Group>
                    ) : null
                }
            >
                {selectedRecipe && (() => {
                    const detailGallery =
                        selectedRecipe.images && selectedRecipe.images.length > 0
                            ? [...selectedRecipe.images]
                                  .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
                                  .map((img) => img.url)
                                  .filter(Boolean)
                            : selectedRecipe.imageUrl
                                ? [selectedRecipe.imageUrl]
                                : [];

                    const sellPrice = selectedRecipe.finalPrice || selectedRecipe.suggestedPrice || selectedRecipe.cost || 0;
                    const safeYield = selectedRecipe.yield && selectedRecipe.yield > 0 ? selectedRecipe.yield : 1;
                    const unitCost = (selectedRecipe.cost || 0) / safeYield;
                    const unitProfit = sellPrice - unitCost;
                    const marginPct = sellPrice > 0 ? Math.round((unitProfit / sellPrice) * 100) : 0;
                    const totalIngredientCost = (selectedRecipe.ingredients || []).reduce(
                        (sum, ing) => sum + (ing.cost || 0),
                        0
                    );
                    const weightText = formatRecipeWeight(selectedRecipe.finalWeight);

                    const parentUsages = recipes.filter((r) =>
                        (r.subRecipes || []).some((sr) => sr.subRecipeId === selectedRecipe.id)
                    );

                    return (
                        <Stack gap="md">
                            {recipeNavStack.length > 0 && (
                                <Button
                                    size="xs"
                                    variant="light"
                                    color="violet"
                                    w="fit-content"
                                    leftSection={<ArrowLeft size={14} />}
                                    onClick={navigateBackRecipe}
                                >
                                    Voltar para {recipeNavStack[recipeNavStack.length - 1].name}
                                </Button>
                            )}
                            <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
                                <Title order={3} fz={{ base: 20, sm: 24 }} fw={800}>
                                    {selectedRecipe.name}
                                </Title>
                                <Group gap="xs">
                                    <Button
                                        size="xs"
                                        variant="light"
                                        color="gray"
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

                            {!selectedRecipe.isSubRecipe && (
                            <Box
                                p="xs"
                                px="sm"
                                style={{
                                    borderRadius: 12,
                                    border: '1px solid #e2e8f0',
                                    backgroundColor:
                                        selectedRecipe.showInCatalog !== false ? '#ecfdf5' : '#f8fafc',
                                }}
                            >
                                <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
                                    <Box style={{ minWidth: 0 }}>
                                        <Text size="sm" fw={700} c="#0f172a">
                                            Exibir na Vitrine
                                        </Text>
                                        <Text size="xs" c="dimmed">
                                            {selectedRecipe.showInCatalog !== false
                                                ? 'Visível para seus clientes no cardápio digital.'
                                                : 'Oculta da vitrine pública (apenas uso interno).'}
                                        </Text>
                                    </Box>
                                    <Switch
                                        color="emerald"
                                        size="md"
                                        checked={selectedRecipe.showInCatalog !== false}
                                        disabled={togglingVisibilityIds.includes(selectedRecipe.id)}
                                        aria-label="Exibir na Vitrine"
                                        onChange={() => handleToggleCatalogVisibility(selectedRecipe)}
                                    />
                                </Group>
                            </Box>
                            )}

                            {!settings.autoRecalculateRecipeCost && selectedRecipe.hasOutdatedIngredientCost && (
                                <Alert color="yellow" icon={<AlertTriangle size={16} />} title="Preço de insumo atualizado">
                                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                                        <Text size="xs">
                                            Custo salvo: <strong>{formatCurrency(selectedRecipe.cost)}</strong> · Custo atual dos insumos:{' '}
                                            <strong>{formatCurrency(selectedRecipe.currentIngredientsCost)}</strong>.
                                        </Text>
                                        <Button
                                            size="compact-xs"
                                            color="yellow"
                                            onClick={() => openEditForm(selectedRecipe)}
                                        >
                                            Atualizar na edição
                                        </Button>
                                    </Group>
                                </Alert>
                            )}

                            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
                                {/* Left Column: Gallery, Description & Ingredients Table */}
                                <Stack gap="md">
                                    {detailGallery.length > 0 ? (
                                        <Box style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                                            <CardImageCarousel
                                                images={detailGallery}
                                                alt={selectedRecipe.name}
                                                height={240}
                                                fit="contain"
                                                bgColor="#f8fafc"
                                            />
                                        </Box>
                                    ) : (
                                        <Center
                                            h={160}
                                            style={{
                                                borderRadius: 14,
                                                border: '1px dashed #cbd5e1',
                                                backgroundColor: '#f8fafc',
                                            }}
                                        >
                                            <Stack align="center" gap={4}>
                                                <ChefHat size={34} color="#94a3b8" strokeWidth={1.4} />
                                                <Text size="xs" c="dimmed">
                                                    Nenhuma foto cadastrada para esta receita
                                                </Text>
                                            </Stack>
                                        </Center>
                                    )}

                                    <Box>
                                        <Text fw={700} size="sm" mb={4}>
                                            Descrição na Vitrine
                                        </Text>
                                        {selectedRecipe.description ? (
                                            <Text size="sm" c="dimmed" style={{ whiteSpace: 'pre-line', lineHeight: 1.55 }}>
                                                {selectedRecipe.description}
                                            </Text>
                                        ) : (
                                            <Text size="xs" c="dimmed" fs="italic">
                                                Sem descrição cadastrada.
                                            </Text>
                                        )}
                                    </Box>

                                    <Card withBorder radius="md" p="sm">
                                        <Group justify="space-between" mb="xs">
                                            <Text fw={700} size="sm">
                                                Componentes ({(selectedRecipe.ingredients?.length || 0) + (selectedRecipe.subRecipes?.length || 0)})
                                            </Text>
                                            <Text size="xs" fw={700} c="dimmed">
                                                Total: {formatCurrency(
                                                    (totalIngredientCost + (selectedRecipe.subRecipes || []).reduce((s, sr) => s + (sr.cost || 0), 0))
                                                    || selectedRecipe.cost
                                                    || 0
                                                )}
                                            </Text>
                                        </Group>
                                        {(!selectedRecipe.ingredients || selectedRecipe.ingredients.length === 0)
                                        && (!selectedRecipe.subRecipes || selectedRecipe.subRecipes.length === 0) ? (
                                            <Text size="xs" c="dimmed">
                                                Nenhum ingrediente ou sub-receita vinculada.
                                            </Text>
                                        ) : (
                                            <Stack gap="xs">
                                                {(selectedRecipe.subRecipes || []).map((sr) => {
                                                    const isExpanded = expandedSubRecipeIds.includes(sr.subRecipeId);
                                                    const sourceSub = recipes.find((r) => r.id === sr.subRecipeId);
                                                    const subIngredients = sourceSub?.ingredients || [];
                                                    return (
                                                        <Paper key={`detail-sub-${sr.subRecipeId}`} withBorder radius="sm" p="xs" bg="#faf5ff">
                                                            <Group justify="space-between" wrap="nowrap" gap="xs">
                                                                <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
                                                                    <Badge size="xs" variant="light" color="violet" style={{ flexShrink: 0 }}>
                                                                        Sub-receita
                                                                    </Badge>
                                                                    <Text size="xs" fw={700} truncate>
                                                                        {sr.subRecipeName || `Sub-receita #${sr.subRecipeId}`}
                                                                    </Text>
                                                                    <Badge size="xs" variant="outline" color="violet" style={{ flexShrink: 0 }}>
                                                                        {sr.factor}x
                                                                    </Badge>
                                                                </Group>
                                                                <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
                                                                    <Text size="xs" fw={700} c="violet.8">
                                                                        {formatCurrency(sr.cost || 0)}
                                                                    </Text>
                                                                    <ActionIcon
                                                                        size="xs"
                                                                        variant="subtle"
                                                                        color="violet"
                                                                        aria-label="Inspecionar ingredientes da sub-receita"
                                                                        onClick={() =>
                                                                            setExpandedSubRecipeIds((prev) =>
                                                                                isExpanded
                                                                                    ? prev.filter((id) => id !== sr.subRecipeId)
                                                                                    : [...prev, sr.subRecipeId]
                                                                            )
                                                                        }
                                                                    >
                                                                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                                    </ActionIcon>
                                                                    {sourceSub && (
                                                                        <Tooltip label="Abrir receita original">
                                                                            <ActionIcon
                                                                                size="xs"
                                                                                variant="subtle"
                                                                                color="gray"
                                                                                aria-label="Abrir receita original"
                                                                                onClick={() => navigateToRecipe(sourceSub)}
                                                                            >
                                                                                <ExternalLink size={12} />
                                                                            </ActionIcon>
                                                                        </Tooltip>
                                                                    )}
                                                                </Group>
                                                            </Group>
                                                            <Collapse expanded={isExpanded}>
                                                                <Stack gap={4} mt="xs" pt="xs" style={{ borderTop: '1px dashed #ddd6fe' }}>
                                                                    {subIngredients.length === 0 ? (
                                                                        <Text size="11px" c="dimmed">
                                                                            Sem ingredientes diretos cadastrados nesta sub-receita.
                                                                        </Text>
                                                                    ) : (
                                                                        subIngredients.map((si) => (
                                                                            <Group key={si.productId} justify="space-between" wrap="nowrap">
                                                                                <Text size="11px" c="dimmed" truncate>
                                                                                    • {si.productName} ({Number((si.quantity * sr.factor).toFixed(2))} {si.unit || 'g'})
                                                                                </Text>
                                                                                <Text size="11px" fw={600} c="violet.8">
                                                                                    {formatCurrency((si.cost || 0) * sr.factor)}
                                                                                </Text>
                                                                            </Group>
                                                                        ))
                                                                    )}
                                                                </Stack>
                                                            </Collapse>
                                                        </Paper>
                                                    );
                                                })}
                                                {(selectedRecipe.ingredients || []).length > 0 && (
                                                    <Table verticalSpacing={6} fz="xs">
                                                        <Table.Thead>
                                                            <Table.Tr>
                                                                <Table.Th>Insumo</Table.Th>
                                                                <Table.Th>Qtd.</Table.Th>
                                                                <Table.Th style={{ textAlign: 'right' }}>Custo (%)</Table.Th>
                                                            </Table.Tr>
                                                        </Table.Thead>
                                                        <Table.Tbody>
                                                            {(selectedRecipe.ingredients || []).map((ing) => {
                                                                const combinedTotal =
                                                                    totalIngredientCost +
                                                                    (selectedRecipe.subRecipes || []).reduce((s, sr) => s + (sr.cost || 0), 0);
                                                                const sharePct =
                                                                    combinedTotal > 0
                                                                        ? Math.round(((ing.cost || 0) / combinedTotal) * 100)
                                                                        : 0;
                                                                return (
                                                                    <Table.Tr key={ing.productId}>
                                                                        <Table.Td fw={600}>
                                                                            {ing.productName || `Produto #${ing.productId}`}
                                                                        </Table.Td>
                                                                        <Table.Td c="dimmed">
                                                                            {ing.quantity} {ing.unit || 'g'}
                                                                        </Table.Td>
                                                                        <Table.Td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                                                            <Text span fw={700}>
                                                                                {formatCurrency(ing.cost || 0)}
                                                                            </Text>{' '}
                                                                            <Text span fz={11} c="dimmed">
                                                                                ({sharePct}%)
                                                                            </Text>
                                                                        </Table.Td>
                                                                    </Table.Tr>
                                                                );
                                                            })}
                                                        </Table.Tbody>
                                                    </Table>
                                                )}
                                            </Stack>
                                        )}
                                    </Card>
                                </Stack>

                                {/* Right Column: Financial KPIs & Pricing Breakdown */}
                                <Stack gap="md">
                                    <SimpleGrid cols={2} spacing="xs">
                                        {!selectedRecipe.isSubRecipe && (
                                            <>
                                        <Card withBorder radius="md" p="sm" style={{ backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' }}>
                                            <Text fz={11} fw={700} c="emerald.8">
                                                PREÇO FINAL
                                            </Text>
                                            <Text fz={22} fw={900} c="emerald.9" lh={1.2}>
                                                {formatCurrency(sellPrice)}
                                            </Text>
                                            <Text fz={11} c="emerald.8">
                                                {safeYield > 1 ? `Por unidade (rende ${safeYield})` : 'Por receita'}
                                            </Text>
                                        </Card>

                                        <Card withBorder radius="md" p="sm" style={{ backgroundColor: '#f8fafc' }}>
                                            <Text fz={11} fw={700} c="dimmed">
                                                MARGEM APROX.
                                            </Text>
                                            <Text
                                                fz={22}
                                                fw={900}
                                                c={marginPct >= 45 ? 'emerald.7' : marginPct >= 25 ? 'yellow.8' : 'red.6'}
                                                lh={1.2}
                                            >
                                                {marginPct}%
                                            </Text>
                                            <Text fz={11} c="dimmed">
                                                Lucro: {formatCurrency(unitProfit)} / un.
                                            </Text>
                                        </Card>
                                            </>
                                        )}

                                        <Card withBorder radius="md" p="sm">
                                            <Text fz={11} fw={700} c="dimmed">
                                                CUSTO TOTAL INSUMOS
                                            </Text>
                                            <Text fz={18} fw={800} lh={1.25}>
                                                {formatCurrency(selectedRecipe.cost || 0)}
                                            </Text>
                                            {!selectedRecipe.isSubRecipe && safeYield > 1 && (
                                                <Text fz={11} c="dimmed">
                                                    {formatCurrency(unitCost)} / unid.
                                                </Text>
                                            )}
                                        </Card>

                                        <Card withBorder radius="md" p="sm">
                                            <Text fz={11} fw={700} c="dimmed">
                                                {selectedRecipe.isSubRecipe ? 'PESO APROXIMADO' : 'PESO & RENDIMENTO'}
                                            </Text>
                                            {!selectedRecipe.isSubRecipe && (
                                            <Group gap={6} mt={2} wrap="nowrap">
                                                <Package size={15} color="#64748b" />
                                                <Text fz={15} fw={800}>
                                                    {safeYield} {safeYield === 1 ? 'unid.' : 'porções'}
                                                </Text>
                                            </Group>
                                            )}
                                            <Text fz={selectedRecipe.isSubRecipe ? 18 : 11} fw={selectedRecipe.isSubRecipe ? 800 : 400} c={selectedRecipe.isSubRecipe ? undefined : 'dimmed'}>
                                                {weightText ? (selectedRecipe.isSubRecipe ? weightText : `Peso aprox.: ${weightText}`) : 'Peso não informado'}
                                            </Text>
                                        </Card>
                                    </SimpleGrid>

                                    {parentUsages.length > 0 && (
                                        <Card withBorder radius="md" p="md" bg="#f5f3ff" style={{ borderColor: '#ddd6fe' }}>
                                            <Group justify="space-between" mb="xs">
                                                <Text fw={700} size="sm" c="violet.9">
                                                    Usada nas receitas ({parentUsages.length})
                                                </Text>
                                            </Group>
                                            <Stack gap={6}>
                                                {parentUsages.map((parent) => {
                                                    const link = parent.subRecipes?.find((sr) => sr.subRecipeId === selectedRecipe.id);
                                                    return (
                                                        <Paper
                                                            key={parent.id}
                                                            withBorder
                                                            radius="sm"
                                                            p="xs"
                                                            style={{ cursor: 'pointer' }}
                                                            onClick={() => navigateToRecipe(parent)}
                                                        >
                                                            <Group justify="space-between" wrap="nowrap">
                                                                <Box style={{ minWidth: 0 }}>
                                                                    <Text size="xs" fw={700} truncate>
                                                                        {parent.name}
                                                                    </Text>
                                                                    <Text size="11px" c="dimmed">
                                                                        Fator utilizado: {link ? `${link.factor}x` : '1x'}
                                                                    </Text>
                                                                </Box>
                                                                <ExternalLink size={14} color="#7c3aed" />
                                                            </Group>
                                                        </Paper>
                                                    );
                                                })}
                                            </Stack>
                                        </Card>
                                    )}

                                    {!selectedRecipe.isSubRecipe && (
                                    <Card withBorder radius="md" p="md">
                                        <Text fw={700} size="sm" mb="xs">
                                            Parâmetros & Preços Sugeridos
                                        </Text>
                                        <Stack gap={8}>
                                            <Group justify="space-between">
                                                <Text size="xs" c="dimmed">Sugerido Venda Direta</Text>
                                                <Text size="sm" fw={700}>
                                                    {formatCurrency(selectedRecipe.suggestedPrice || selectedRecipe.cost || 0)}
                                                </Text>
                                            </Group>
                                            <Group justify="space-between">
                                                <Text size="xs" c="dimmed">Sugerido Plataforma / iFood</Text>
                                                <Text size="sm" fw={700}>
                                                    {formatCurrency(selectedRecipe.suggestedPlatformPrice || selectedRecipe.suggestedPrice || 0)}
                                                </Text>
                                            </Group>
                                            <Divider my={2} />
                                            <Group justify="space-between">
                                                <Text size="xs" c="dimmed">Custos Fixos + Variáveis</Text>
                                                <Text size="xs" fw={600}>
                                                    {((selectedRecipe.fixedCostsPercentage || 0) + (selectedRecipe.variableCostsPercentage || 0)).toFixed(1)}%
                                                </Text>
                                            </Group>
                                            <Group justify="space-between">
                                                <Text size="xs" c="dimmed">Lucro Markup Configurado</Text>
                                                <Text size="xs" fw={600}>
                                                    {(selectedRecipe.profitPercentage ?? 100).toFixed(0)}%
                                                </Text>
                                            </Group>
                                            <Group justify="space-between">
                                                <Text size="xs" c="dimmed">Taxas (Cartão / Plataforma)</Text>
                                                <Text size="xs" fw={600}>
                                                    {(selectedRecipe.cardFeePercentage ?? 0).toFixed(1)}% / {(selectedRecipe.platformFeePercentage ?? 0).toFixed(1)}%
                                                </Text>
                                            </Group>
                                        </Stack>
                                    </Card>
                                    )}
                                    <Card withBorder radius="md" p="md" bg="#f8fafc">
                                        <Group justify="space-between" mb="xs">
                                            <Group gap={6}>
                                                <History size={15} color="#059669" />
                                                <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                                                    Histórico de Reajustes
                                                </Text>
                                            </Group>
                                            {recipeHistory.length > 0 && (
                                                <Badge size="xs" variant="light" color="gray">
                                                    {recipeHistory.length} {recipeHistory.length === 1 ? 'registro' : 'registros'}
                                                </Badge>
                                            )}
                                        </Group>
                                        {loadingRecipeHistory ? (
                                            <Group gap="xs" py="xs">
                                                <Loader size="xs" />
                                                <Text size="xs" c="dimmed">Carregando histórico...</Text>
                                            </Group>
                                        ) : recipeHistory.length === 0 ? (
                                            <Text size="xs" c="dimmed">Nenhum registro de reajuste encontrado.</Text>
                                        ) : (
                                            <Stack gap={6} mah={210} style={{ overflowY: 'auto' }}>
                                                {recipeHistory.map((item, idx) => {
                                                    const prev = recipeHistory[idx + 1];
                                                    const diff = prev ? item.suggestedPrice - prev.suggestedPrice : 0;
                                                    const diffPct = prev && prev.suggestedPrice > 0
                                                        ? (diff / prev.suggestedPrice) * 100
                                                        : 0;
                                                    return (
                                                        <Paper key={item.id} withBorder radius="sm" p="xs" bg="#ffffff">
                                                            <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                                                                <Box style={{ minWidth: 0 }}>
                                                                    <Text size="xs" fw={600} truncate title={item.reason}>
                                                                        {item.reason}
                                                                    </Text>
                                                                    <Text size="11px" c="dimmed">
                                                                        {new Date(item.recordedAt).toLocaleString('pt-BR', {
                                                                            day: '2-digit',
                                                                            month: '2-digit',
                                                                            year: 'numeric',
                                                                            hour: '2-digit',
                                                                            minute: '2-digit',
                                                                        })}
                                                                    </Text>
                                                                </Box>
                                                                <Box style={{ textAlign: 'right', flexShrink: 0 }}>
                                                                    <Text size="xs" fw={700} c="emerald.7">
                                                                        {formatCurrency(item.suggestedPrice)}
                                                                    </Text>
                                                                    <Text size="11px" c="dimmed">
                                                                        Custo: {formatCurrency(item.cost)} · Plat.: {formatCurrency(item.suggestedPlatformPrice)}
                                                                    </Text>
                                                                    {prev && Math.abs(diff) >= 0.01 && (
                                                                        <Badge
                                                                            size="xs"
                                                                            variant="light"
                                                                            color={diff > 0 ? 'red' : 'emerald'}
                                                                            mt={2}
                                                                        >
                                                                            {diff > 0 ? '+' : ''}
                                                                            {formatCurrency(diff)} ({diff > 0 ? '+' : ''}
                                                                            {diffPct.toFixed(1)}%)
                                                                        </Badge>
                                                                    )}
                                                                </Box>
                                                            </Group>
                                                        </Paper>
                                                    );
                                                })}
                                            </Stack>
                                        )}
                                    </Card>

                                    <Group justify="space-between" mt="auto" pt="xs">
                                        <Button
                                            variant="light"
                                            color="red"
                                            size="xs"
                                            leftSection={<Trash2 size={14} />}
                                            onClick={() => setDeleteRecipeId(selectedRecipe.id)}
                                        >
                                            Excluir Receita
                                        </Button>
                                        <Button
                                            variant="subtle"
                                            color="gray"
                                            size="xs"
                                            onClick={() => setSelectedRecipe(null)}
                                        >
                                            Fechar
                                        </Button>
                                    </Group>
                                </Stack>
                            </SimpleGrid>
                        </Stack>
                    );
                })()}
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
            <ConfirmModal
                opened={bulkDeleteConfirmOpen}
                onClose={() => setBulkDeleteConfirmOpen(false)}
                onConfirm={handleBulkDeleteRecipes}
                title={`Excluir ${selectedRecipeIds.length} receita(s)`}
                message="Tem certeza que deseja excluir as receitas selecionadas? Receitas vinculadas a pedidos serão mantidas automaticamente e listadas ao final."
                confirmLabel="Excluir selecionadas"
                loading={bulkDeleting}
            />
        </Stack>
    );
}

export default Recipes;
