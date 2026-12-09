import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRegisterUnsavedChanges } from '../contexts/unsavedChangesDef';
import { useMediaQuery } from '@mantine/hooks';
import {
    ActionIcon,
    Alert,
    Badge,
    Box,
    Button,
    Card,
    Checkbox,
    Divider,
    FileInput,
    Grid,
    Group,
    Loader,
    NumberInput,
    Paper,
    SegmentedControl,
    SimpleGrid,
    Stack,
    Stepper,
    Switch,
    Table,
    Tabs,
    Text,
    TextInput,
    Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    ChefHat,
    Download,
    FileSpreadsheet,
    Info,
    Package,
    Sliders,
    Sparkles,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import {
    api,
    type ConfirmSpreadsheetImportResult,
    type CsvInspectResult,
    type SpreadsheetCell,
    type SpreadsheetInspectResult,
    type SpreadsheetProductsMapping,
    type SpreadsheetRecipesMapping,
} from '../services/api';
import { CsvReviewQueue } from '../components/CsvReviewQueue';
import { ResponsiveSelect } from '../components/ResponsiveSelect';
import { SpreadsheetGrid, type GridHighlightMeta } from '../components/SpreadsheetGrid';
import { DECIMAL_SEPARATORS } from '../utils/format';
import {
    columnNumberToLetter,
    extractPercentageFromCell,
    extractProductsFromSheet,
    extractRecipesFromSheets,
    getCellAt,
    normalizeSpreadsheetName,
    parseNumberFromCell,
    type DraftImportProduct,
    type DraftImportRecipe,
    type ProductUnitOption,
} from '../utils/spreadsheetExtractor';

type ProductFieldTarget = 'name' | 'packageQuantity' | 'price' | 'unit' | 'supplier';
type RecipeFieldTarget =
    | 'ingredientName'
    | 'ingredientQty'
    | 'recipeName'
    | 'fixedCosts'
    | 'profit'
    | 'yield'
    | 'cardFee'
    | 'platformFee'
    | 'companyProfit'
    | 'salaryProfit';

const PRODUCT_TARGET_META: Record<ProductFieldTarget, { label: string; color: string; required?: boolean }> = {
    name: { label: 'Nome do Insumo', color: '#059669', required: true },
    packageQuantity: { label: 'Qtd. Embalagem', color: '#2563eb', required: true },
    price: { label: 'Preço Pago (R$)', color: '#d97706', required: true },
    unit: { label: 'Unidade (opcional)', color: '#7c3aed' },
    supplier: { label: 'Fornecedor (opcional)', color: '#475569' },
};

const UNIT_OPTIONS = [
    { value: 'g', label: 'g (gramas)' },
    { value: 'ml', label: 'ml (mililitros)' },
    { value: 'un', label: 'un (unidades)' },
];

export default function ImportSpreadsheet() {
    const isMobile = useMediaQuery('(max-width: 40em)');
    const [activeStep, setActiveStep] = useState(0);

    // Step 1: Upload & inspection state
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [inspecting, setInspecting] = useState(false);
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);
    const [inspectResult, setInspectResult] = useState<SpreadsheetInspectResult | null>(null);
    const [csvResult, setCsvResult] = useState<CsvInspectResult | null>(null);
    const [existingProductKeys, setExistingProductKeys] = useState<Set<string>>(new Set());
    const [existingRecipeKeys, setExistingRecipeKeys] = useState<Set<string>>(new Set());

    // Step 2: Products mapping state
    const [importProductsEnabled, setImportProductsEnabled] = useState(true);
    const [productsMapping, setProductsMapping] = useState<SpreadsheetProductsMapping>({
        sheetName: '',
        startRow: 2,
        nameColumn: null,
        packageQuantityColumn: null,
        priceColumn: null,
        unitColumn: null,
        supplierColumn: null,
    });
    const [unitInferenceMode, setUnitInferenceMode] = useState<'auto' | ProductUnitOption>('auto');
    const [activeProductTarget, setActiveProductTarget] = useState<ProductFieldTarget>('name');

    // Step 3: Recipes & GlobalSettings mapping state
    const [importRecipesEnabled, setImportRecipesEnabled] = useState(true);
    const [recipesMapping, setRecipesMapping] = useState<SpreadsheetRecipesMapping>({
        sheetNames: [],
        templateSheetName: '',
        nameCell: null,
        useSheetNameAsRecipeName: false,
        ingredientsStartRow: 5,
        ingredientsEndRow: null,
        ingredientNameColumn: null,
        ingredientQuantityColumn: null,
        fixedCostsCell: null,
        profitCell: null,
        yieldCell: null,
        cardFeeCell: null,
        platformFeeCell: null,
        descriptionCell: null,
        categoryCell: null,
    });
    const [activeRecipeTarget, setActiveRecipeTarget] = useState<RecipeFieldTarget>('ingredientName');
    const [recipeManualDefaults, setRecipeManualDefaults] = useState({
        fixedCostsPercentage: 30,
        profitPercentage: 100,
        yield: 1,
        cardFeePercentage: 2,
        platformFeePercentage: 12,
        category: '',
    });
    const [companyProfitCell, setCompanyProfitCell] = useState<string | null>(null);
    const [salaryProfitCell, setSalaryProfitCell] = useState<string | null>(null);

    // Step 4: Editable drafts & confirmation state
    const [duplicateProductStrategy, setDuplicateProductStrategy] = useState<'skip' | 'updatePrice'>('skip');
    const [duplicateRecipeStrategy, setDuplicateRecipeStrategy] = useState<'skip' | 'createCopy'>('skip');
    const [draftProducts, setDraftProducts] = useState<DraftImportProduct[]>([]);
    const [draftRecipes, setDraftRecipes] = useState<DraftImportRecipe[]>([]);
    const [applyGlobalSettings, setApplyGlobalSettings] = useState(false);
    const [companyProfitPct, setCompanyProfitPct] = useState<number>(10);
    const [salaryProfitPct, setSalaryProfitPct] = useState<number>(90);
    const [confirming, setConfirming] = useState(false);
    const [importSummary, setImportSummary] = useState<ConfirmSpreadsheetImportResult | null>(null);

    useRegisterUnsavedChanges('import-spreadsheet', activeStep > 0 && !importSummary);

    const sheetOptions = useMemo(
        () => (inspectResult?.sheets || []).map((s) => ({ value: s.name, label: s.name })),
        [inspectResult]
    );

    const activeProductsSheet = useMemo(
        () => inspectResult?.sheets.find((s) => s.name === productsMapping.sheetName),
        [inspectResult, productsMapping.sheetName]
    );

    const activeTemplateRecipeSheet = useMemo(() => {
        if (!inspectResult) return undefined;
        return (
            inspectResult.sheets.find((s) => s.name === recipesMapping.templateSheetName) ||
            inspectResult.sheets.find((s) => s.name === recipesMapping.sheetNames[0]) ||
            inspectResult.sheets[0]
        );
    }, [inspectResult, recipesMapping.templateSheetName, recipesMapping.sheetNames]);

    const handleDownloadTemplate = async () => {
        setDownloadingTemplate(true);
        try {
            await api.downloadSpreadsheetTemplate();
            notifications.show({
                title: 'Modelo baixado',
                message: 'Planilha modelo-preciffica.xlsx pronta para preencher!',
                color: 'emerald',
            });
        } catch (err) {
            notifications.show({
                title: 'Erro ao baixar',
                message: err instanceof Error ? err.message : 'Não foi possível baixar o modelo.',
                color: 'red',
            });
        } finally {
            setDownloadingTemplate(false);
        }
    };

    const handleFileSelected = async (file: File | null) => {
        setSelectedFile(file);
        if (!file) return;

        const lowerName = file.name.toLowerCase();
        const isCsv = lowerName.endsWith('.csv');
        const isXlsx = lowerName.endsWith('.xlsx');

        if (!isCsv && !isXlsx) {
            notifications.show({
                title: 'Formato inválido',
                message: 'Selecione um arquivo no formato .xlsx ou .csv.',
                color: 'red',
            });
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            notifications.show({
                title: 'Arquivo muito grande',
                message: 'O tamanho máximo permitido é 10 MB.',
                color: 'red',
            });
            return;
        }

        setInspecting(true);
        setImportSummary(null);

        if (isCsv) {
            setInspectResult(null);
            try {
                const csvRes = await api.inspectCsv(file);
                if (!csvRes.isSuccess || !csvRes.data) {
                    throw new Error(csvRes.message || 'Falha ao analisar o arquivo CSV.');
                }
                setCsvResult(csvRes.data);
                notifications.show({
                    title: 'CSV processado',
                    message: `${csvRes.data.validCount} item(ns) pronto(s) e ${csvRes.data.pendingCount} com pendência.`,
                    color: csvRes.data.pendingCount > 0 ? 'orange' : 'emerald',
                });
            } catch (err) {
                notifications.show({
                    title: 'Erro ao ler CSV',
                    message: err instanceof Error ? err.message : 'Não foi possível ler o arquivo CSV.',
                    color: 'red',
                });
            } finally {
                setInspecting(false);
            }
            return;
        }

        setCsvResult(null);
        try {
            const [inspectRes, productsRes, recipesRes] = await Promise.all([
                api.inspectSpreadsheet(file),
                api.getProducts().catch(() => null),
                api.getRecipes().catch(() => null),
            ]);

            if (!inspectRes.isSuccess || !inspectRes.data) {
                throw new Error(inspectRes.message || 'Falha ao analisar planilha.');
            }

            const data = inspectRes.data;
            setInspectResult(data);

            const prodKeys = new Set<string>();
            if (productsRes?.isSuccess && Array.isArray(productsRes.data)) {
                for (const p of productsRes.data) {
                    prodKeys.add(normalizeSpreadsheetName(p.name));
                }
            }
            setExistingProductKeys(prodKeys);

            const recKeys = new Set<string>();
            if (recipesRes?.isSuccess && Array.isArray(recipesRes.data)) {
                for (const r of recipesRes.data) {
                    recKeys.add(normalizeSpreadsheetName(r.name));
                }
            }
            setExistingRecipeKeys(recKeys);

            // Initialize Step 2 mapping
            const suggestedProd = data.suggestedMapping.products;
            if (suggestedProd) {
                setImportProductsEnabled(true);
                setProductsMapping({ ...suggestedProd });
            } else {
                setImportProductsEnabled(true);
                setProductsMapping({
                    sheetName: data.sheets[0]?.name || '',
                    startRow: 2,
                    nameColumn: null,
                    packageQuantityColumn: null,
                    priceColumn: null,
                    unitColumn: null,
                    supplierColumn: null,
                });
            }

            // Initialize Step 3 mapping
            const suggestedRec = data.suggestedMapping.recipes;
            if (suggestedRec && suggestedRec.sheetNames.length > 0) {
                setImportRecipesEnabled(true);
                setRecipesMapping({ ...suggestedRec });
            } else {
                const fallbackSheet = data.sheets.find((s) => s.name !== suggestedProd?.sheetName)?.name || data.sheets[0]?.name || '';
                setImportRecipesEnabled(Boolean(suggestedRec?.sheetNames?.length));
                setRecipesMapping({
                    sheetNames: fallbackSheet ? [fallbackSheet] : [],
                    templateSheetName: fallbackSheet,
                    nameCell: null,
                    useSheetNameAsRecipeName: true,
                    ingredientsStartRow: 5,
                    ingredientsEndRow: null,
                    ingredientNameColumn: null,
                    ingredientQuantityColumn: null,
                    fixedCostsCell: null,
                    profitCell: null,
                    yieldCell: null,
                    cardFeeCell: null,
                    platformFeeCell: null,
                    descriptionCell: null,
                    categoryCell: null,
                });
            }

            const suggestedGs = data.suggestedMapping.globalSettings;
            setCompanyProfitCell(suggestedGs?.companyProfitCell || null);
            setSalaryProfitCell(suggestedGs?.salaryProfitCell || null);
            if (
                suggestedGs?.companyProfitPercentage != null &&
                suggestedGs?.salaryProfitPercentage != null
            ) {
                setCompanyProfitPct(suggestedGs.companyProfitPercentage);
                setSalaryProfitPct(suggestedGs.salaryProfitPercentage);
                setApplyGlobalSettings(
                    Math.abs(suggestedGs.companyProfitPercentage + suggestedGs.salaryProfitPercentage - 100) < 0.01
                );
            } else {
                setApplyGlobalSettings(false);
            }

            notifications.show({
                title: data.detectedTemplateLabel,
                message: `${data.sheets.length} aba(s) carregadas com sucesso.`,
                color: 'emerald',
            });
        } catch (err) {
            setInspectResult(null);
            notifications.show({
                title: 'Erro ao ler planilha',
                message: err instanceof Error ? err.message : 'Verifique se o arquivo .xlsx é válido.',
                color: 'red',
            });
        } finally {
            setInspecting(false);
        }
    };

    const productColumnOptions = useMemo(() => {
        const count = Math.max(1, Math.min(activeProductsSheet?.columnCount || 10, 26));
        return Array.from({ length: count }, (_, i) => {
            const col = columnNumberToLetter(i + 1);
            return { value: col, label: `Coluna ${col}` };
        });
    }, [activeProductsSheet]);

    const recipeColumnOptions = useMemo(() => {
        const count = Math.max(1, Math.min(activeTemplateRecipeSheet?.columnCount || 12, 26));
        return Array.from({ length: count }, (_, i) => {
            const col = columnNumberToLetter(i + 1);
            return { value: col, label: `Coluna ${col}` };
        });
    }, [activeTemplateRecipeSheet]);

    const productMappedColumns = useMemo(() => {
        const map: Record<string, GridHighlightMeta> = {};
        if (productsMapping.nameColumn) map[productsMapping.nameColumn] = PRODUCT_TARGET_META.name;
        if (productsMapping.packageQuantityColumn) map[productsMapping.packageQuantityColumn] = PRODUCT_TARGET_META.packageQuantity;
        if (productsMapping.priceColumn) map[productsMapping.priceColumn] = PRODUCT_TARGET_META.price;
        if (productsMapping.unitColumn) map[productsMapping.unitColumn] = PRODUCT_TARGET_META.unit;
        if (productsMapping.supplierColumn) map[productsMapping.supplierColumn] = PRODUCT_TARGET_META.supplier;
        return map;
    }, [productsMapping]);

    const recipeGridMode: 'column' | 'cell' =
        activeRecipeTarget === 'ingredientName' || activeRecipeTarget === 'ingredientQty'
            ? 'column'
            : 'cell';

    const recipeMappedColumns = useMemo(() => {
        const map: Record<string, GridHighlightMeta> = {};
        if (recipesMapping.ingredientNameColumn) {
            map[recipesMapping.ingredientNameColumn] = { label: 'Insumo', color: '#059669' };
        }
        if (recipesMapping.ingredientQuantityColumn) {
            map[recipesMapping.ingredientQuantityColumn] = { label: 'Qtd. Usada', color: '#2563eb' };
        }
        return map;
    }, [recipesMapping.ingredientNameColumn, recipesMapping.ingredientQuantityColumn]);

    const recipeMappedCells = useMemo(() => {
        const map: Record<string, GridHighlightMeta> = {};
        if (!recipesMapping.useSheetNameAsRecipeName && recipesMapping.nameCell) {
            map[recipesMapping.nameCell.toUpperCase()] = { label: 'Nome', color: '#059669' };
        }
        if (recipesMapping.fixedCostsCell) {
            map[recipesMapping.fixedCostsCell.toUpperCase()] = { label: 'Custos %', color: '#d97706' };
        }
        if (recipesMapping.profitCell) {
            map[recipesMapping.profitCell.toUpperCase()] = { label: 'Lucro %', color: '#7c3aed' };
        }
        if (recipesMapping.yieldCell) {
            map[recipesMapping.yieldCell.toUpperCase()] = { label: 'Rend.', color: '#0284c7' };
        }
        if (recipesMapping.cardFeeCell) {
            map[recipesMapping.cardFeeCell.toUpperCase()] = { label: 'Tx Cartão', color: '#ea580c' };
        }
        if (recipesMapping.platformFeeCell) {
            const addr = recipesMapping.platformFeeCell.toUpperCase();
            map[addr] = map[addr]
                ? { label: 'Tx Cartão/App', color: '#ea580c' }
                : { label: 'Tx App', color: '#db2777' };
        }
        if (companyProfitCell) {
            map[companyProfitCell.toUpperCase()] = { label: 'Empresa %', color: '#0d9488' };
        }
        if (salaryProfitCell) {
            map[salaryProfitCell.toUpperCase()] = { label: 'Salário %', color: '#0f766e' };
        }
        return map;
    }, [recipesMapping, companyProfitCell, salaryProfitCell]);

    const handleProductColumnSelect = (col: string) => {
        setProductsMapping((prev) => ({
            ...prev,
            nameColumn: activeProductTarget === 'name' ? col : prev.nameColumn === col ? null : prev.nameColumn,
            packageQuantityColumn: activeProductTarget === 'packageQuantity' ? col : prev.packageQuantityColumn === col ? null : prev.packageQuantityColumn,
            priceColumn: activeProductTarget === 'price' ? col : prev.priceColumn === col ? null : prev.priceColumn,
            unitColumn: activeProductTarget === 'unit' ? col : prev.unitColumn === col ? null : prev.unitColumn,
            supplierColumn: activeProductTarget === 'supplier' ? col : prev.supplierColumn === col ? null : prev.supplierColumn,
        }));

        // Advance active field helper automatically
        const order: ProductFieldTarget[] = ['name', 'packageQuantity', 'price', 'unit', 'supplier'];
        const nextIdx = order.indexOf(activeProductTarget) + 1;
        if (nextIdx < order.length) setActiveProductTarget(order[nextIdx]);
    };

    const handleRecipeColumnSelect = (col: string) => {
        setRecipesMapping((prev) => ({
            ...prev,
            ingredientNameColumn: activeRecipeTarget === 'ingredientName' ? col : prev.ingredientNameColumn,
            ingredientQuantityColumn: activeRecipeTarget === 'ingredientQty' ? col : prev.ingredientQuantityColumn,
        }));
        if (activeRecipeTarget === 'ingredientName') setActiveRecipeTarget('ingredientQty');
    };

    const handleRecipeCellSelect = (address: string) => {
        switch (activeRecipeTarget) {
            case 'recipeName':
                setRecipesMapping((prev) => ({ ...prev, useSheetNameAsRecipeName: false, nameCell: address }));
                break;
            case 'fixedCosts':
                setRecipesMapping((prev) => ({ ...prev, fixedCostsCell: address }));
                break;
            case 'profit':
                setRecipesMapping((prev) => ({ ...prev, profitCell: address }));
                break;
            case 'yield':
                setRecipesMapping((prev) => ({ ...prev, yieldCell: address }));
                break;
            case 'cardFee':
                setRecipesMapping((prev) => ({ ...prev, cardFeeCell: address }));
                break;
            case 'platformFee':
                setRecipesMapping((prev) => ({ ...prev, platformFeeCell: address }));
                break;
            case 'companyProfit':
                setCompanyProfitCell(address);
                break;
            case 'salaryProfit':
                setSalaryProfitCell(address);
                break;
        }
    };

    const buildDraftsAndGoToReview = () => {
        if (!inspectResult) return;

        const extractedProducts = importProductsEnabled
            ? extractProductsFromSheet(
                  activeProductsSheet,
                  productsMapping,
                  existingProductKeys,
                  unitInferenceMode
              )
            : [];

        const knownKeys = new Set<string>(existingProductKeys);
        for (const p of extractedProducts) {
            knownKeys.add(normalizeSpreadsheetName(p.name));
        }

        const extractedRecipes =
            importRecipesEnabled && recipesMapping.sheetNames.length > 0
                ? extractRecipesFromSheets(
                      inspectResult.sheets,
                      recipesMapping,
                      recipeManualDefaults,
                      knownKeys,
                      existingRecipeKeys
                  )
                : [];

        if (extractedProducts.length === 0 && extractedRecipes.length === 0) {
            notifications.show({
                title: 'Nada para revisar',
                message: 'Mapeie ao menos 1 insumo ou selecione ao menos 1 aba de receita válida.',
                color: 'yellow',
            });
            return;
        }

        // Update global settings percentages from template sheet cells if mapped
        if (activeTemplateRecipeSheet && companyProfitCell && salaryProfitCell) {
            const cPct = extractPercentageFromCell(getCellAt(activeTemplateRecipeSheet, companyProfitCell));
            const sPct = extractPercentageFromCell(getCellAt(activeTemplateRecipeSheet, salaryProfitCell));
            if (cPct !== null && sPct !== null) {
                setCompanyProfitPct(cPct);
                setSalaryProfitPct(sPct);
                setApplyGlobalSettings(Math.abs(cPct + sPct - 100) < 0.01);
            }
        }

        setDraftProducts(extractedProducts);
        setDraftRecipes(extractedRecipes);
        setActiveStep(3);
    };

    const previewCellLabel = (address?: string | null): string => {
        if (!address || !activeTemplateRecipeSheet) return 'Não mapeada';
        const cell: SpreadsheetCell | undefined = getCellAt(activeTemplateRecipeSheet, address);
        if (!cell) return `${address} (vazia)`;
        if (activeRecipeTarget === 'yield') {
            return `${address} → ${parseNumberFromCell(cell) ?? cell.formattedValue}`;
        }
        return `${address} → ${cell.formattedValue}`;
    };

    const missingIngredientCount = useMemo(
        () => draftRecipes.reduce((sum, r) => sum + r.ingredients.filter((i) => i.isMissingProduct).length, 0),
        [draftRecipes]
    );

    const isGlobalSplitValid = Math.abs(companyProfitPct + salaryProfitPct - 100) < 0.01;

    const handleConfirmImport = async () => {
        if (applyGlobalSettings && !isGlobalSplitValid) {
            notifications.show({
                title: 'Divisão de lucro inválida',
                message: 'A soma de Lucro Empresa (%) e Lucro Salário (%) deve ser exatamente 100%.',
                color: 'red',
            });
            return;
        }

        setConfirming(true);
        try {
            const res = await api.confirmSpreadsheetImport({
                duplicateProductStrategy,
                duplicateRecipeStrategy,
                products: draftProducts.map((p) => ({
                    name: p.name.trim(),
                    packageQuantity: Math.max(1, Math.round(p.packageQuantity || 1)),
                    price: Math.max(0, Number((p.price || 0).toFixed(2))),
                    unit: p.unit || 'g',
                    unitWeightGrams:
                        p.unit === 'un' && p.unitWeightGrams && p.unitWeightGrams > 0
                            ? Number(p.unitWeightGrams.toFixed(2))
                            : null,
                    supplier: p.supplier?.trim() || null,
                })),
                recipes: draftRecipes.map((r) => ({
                    name: r.name.trim(),
                    description: r.description?.trim() || null,
                    category: r.category?.trim() || null,
                    yield: Math.max(1, Number(r.yield || 1)),
                    fixedCostsPercentage: Math.max(0, Number(r.fixedCostsPercentage || 0)),
                    variableCostsPercentage: Math.max(0, Number(r.variableCostsPercentage || 0)),
                    profitPercentage: Math.max(0, Number(r.profitPercentage || 0)),
                    cardFeePercentage: Math.max(0, Math.min(99.99, Number(r.cardFeePercentage || 0))),
                    platformFeePercentage: Math.max(0, Math.min(99.99, Number(r.platformFeePercentage || 0))),
                    showInCatalog: r.showInCatalog,
                    ingredients: r.ingredients.map((i) => ({
                        productName: i.productName.trim(),
                        quantityUsed: i.quantityUsed,
                    })),
                })),
                globalSettings: applyGlobalSettings
                    ? {
                          companyProfitPercentage: companyProfitPct,
                          salaryProfitPercentage: salaryProfitPct,
                      }
                    : null,
            });

            if (!res.isSuccess || !res.data) {
                throw new Error(res.message || 'Erro ao confirmar importação.');
            }

            setImportSummary(res.data);
            notifications.show({
                title: 'Importação concluída!',
                message: `${res.data.productsCreated} insumos criados e ${res.data.recipesCreated} receitas importadas.`,
                color: 'emerald',
            });
        } catch (err) {
            notifications.show({
                title: 'Erro ao importar',
                message: err instanceof Error ? err.message : 'Não foi possível concluir a importação.',
                color: 'red',
            });
        } finally {
            setConfirming(false);
        }
    };

    if (importSummary) {
        return (
            <Stack gap="lg" maw={820}>
                <Group gap="xs">
                    <CheckCircle2 size={28} color="#059669" />
                    <Box>
                        <Title order={2}>Importação Concluída!</Title>
                        <Text size="sm" c="dimmed">
                            Seus dados da planilha foram gravados com segurança e precificados pelo motor do Preciffica.
                        </Text>
                    </Box>
                </Group>

                <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm">
                    <Card withBorder radius="md" p="md" bg="#ecfdf5">
                        <Text size="xs" c="#065f46" fw={700}>INSUMOS CRIADOS</Text>
                        <Text fz={28} fw={900} c="#059669">{importSummary.productsCreated}</Text>
                    </Card>
                    <Card withBorder radius="md" p="md">
                        <Text size="xs" c="dimmed" fw={700}>INSUMOS ATUALIZADOS</Text>
                        <Text fz={28} fw={900}>{importSummary.productsUpdated}</Text>
                    </Card>
                    <Card withBorder radius="md" p="md">
                        <Text size="xs" c="dimmed" fw={700}>INSUMOS PULADOS</Text>
                        <Text fz={28} fw={900}>{importSummary.productsSkipped}</Text>
                    </Card>
                    <Card withBorder radius="md" p="md" bg="#eff6ff">
                        <Text size="xs" c="#1d4ed8" fw={700}>RECEITAS IMPORTADAS</Text>
                        <Text fz={28} fw={900} c="#2563eb">{importSummary.recipesCreated}</Text>
                    </Card>
                    <Card withBorder radius="md" p="md">
                        <Text size="xs" c="dimmed" fw={700}>RECEITAS PULADAS</Text>
                        <Text fz={28} fw={900}>{importSummary.recipesSkipped}</Text>
                    </Card>
                    <Card withBorder radius="md" p="md">
                        <Text size="xs" c="dimmed" fw={700}>DIVISÃO GLOBAL</Text>
                        <Text fz={18} fw={800} mt={6}>
                            {importSummary.globalSettingsUpdated ? 'Atualizada' : 'Mantida'}
                        </Text>
                    </Card>
                </SimpleGrid>

                {importSummary.warnings.length > 0 && (
                    <Alert color="yellow" icon={<AlertTriangle size={16} />} title="Avisos durante a vinculação">
                        <Stack gap={4}>
                            {importSummary.warnings.map((w, i) => (
                                <Text key={i} size="xs">{w}</Text>
                            ))}
                        </Stack>
                    </Alert>
                )}

                <Group wrap="wrap" gap="sm">
                    <Button component={Link} to="/products" color="emerald" leftSection={<Package size={16} />}>
                        Ver Ingredientes
                    </Button>
                    <Button component={Link} to="/recipes" variant="light" color="emerald" leftSection={<ChefHat size={16} />}>
                        Ver Receitas
                    </Button>
                    <Button
                        variant="default"
                        onClick={() => {
                            setImportSummary(null);
                            setInspectResult(null);
                            setSelectedFile(null);
                            setActiveStep(0);
                        }}
                    >
                        Importar outra planilha
                    </Button>
                </Group>
            </Stack>
        );
    }

    return (
        <Stack gap="lg" maw={1320}>
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Group gap="xs">
                    <Button
                        component={Link}
                        to="/settings"
                        variant="subtle"
                        color="gray"
                        size="xs"
                        leftSection={<ArrowLeft size={14} />}
                    >
                        Configurações
                    </Button>
                    <Box>
                        <Title order={2}>Importar Planilha (.xlsx)</Title>
                        <Text size="sm" c="dimmed">
                            Migre insumos, fichas técnicas e taxas de uma só vez com reconhecimento automático ou match visual.
                        </Text>
                    </Box>
                </Group>

                <Button
                    size="xs"
                    variant="light"
                    color="emerald"
                    leftSection={<Download size={14} />}
                    loading={downloadingTemplate}
                    onClick={handleDownloadTemplate}
                >
                    Baixar Planilha Modelo (.xlsx)
                </Button>
            </Group>

            <Stepper
                active={activeStep}
                onStepClick={(step) => { if (step < activeStep) setActiveStep(step); }}
                size="sm"
                color="emerald"
                orientation={isMobile ? 'vertical' : 'horizontal'}
            >
                <Stepper.Step label="1. Upload" description="Enviar .xlsx" />
                <Stepper.Step label="2. Insumos" description="Match de colunas" />
                <Stepper.Step label="3. Receitas" description="Aba modelo" />
                <Stepper.Step label="4. Revisão" description="Confirmar" />
            </Stepper>

            {/* STEP 1: Upload */}
            {activeStep === 0 && (
                <Card withBorder radius="md" p="lg">
                    <Stack gap="md">
                        <Alert color="emerald" variant="light" icon={<Sparkles size={18} />} title="Compatível com Planilha 2025, Modelo Preciffica ou qualquer planilha própria">
                            Ao enviar o arquivo, identificamos automaticamente as abas e colunas conhecidas. Se sua planilha for diferente, você só precisa clicar nos campos e depois clicar na coluna/célula correspondente.
                        </Alert>

                        <Paper
                            withBorder
                            p="xl"
                            radius="md"
                            style={{
                                borderStyle: 'dashed',
                                borderWidth: 2,
                                borderColor: inspectResult ? '#059669' : '#cbd5e1',
                                backgroundColor: inspectResult ? '#f0fdf4' : '#f8fafc',
                            }}
                        >
                            <Stack align="center" gap="sm">
                                <FileSpreadsheet size={42} color="#059669" />
                                <Text fw={700} size="md" ta="center">
                                    Selecione sua planilha Excel (.xlsx) ou CSV (.csv)
                                </Text>
                                <Text size="xs" c="dimmed" ta="center" maw={480}>
                                    Seus dados são pré-visualizados e revisados por você antes de qualquer gravação no banco. Tamanho máximo: 10 MB.
                                </Text>
                                <FileInput
                                    accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                                    placeholder="Escolher arquivo .xlsx ou .csv..."
                                    leftSection={<Upload size={15} />}
                                    value={selectedFile}
                                    onChange={handleFileSelected}
                                    disabled={inspecting}
                                    w={{ base: '100%', sm: 340 }}
                                />
                                {inspecting && (
                                    <Group gap="xs">
                                        <Loader size="xs" color="emerald" />
                                        <Text size="xs" c="dimmed">Analisando abas e fórmulas da planilha...</Text>
                                    </Group>
                                )}
                            </Stack>
                        </Paper>

                        {csvResult && (
                            <CsvReviewQueue
                                csvResult={csvResult}
                                onReset={() => {
                                    setCsvResult(null);
                                    setSelectedFile(null);
                                }}
                                onConfirmed={(res) => {
                                    setCsvResult(null);
                                    setImportSummary(res);
                                    setActiveStep(3);
                                }}
                            />
                        )}

                        {inspectResult && (
                            <Card withBorder radius="md" p="md" bg="#ffffff">
                                <Stack gap="sm">
                                    <Group justify="space-between" wrap="wrap" gap="xs">
                                        <Group gap="xs">
                                            <Badge
                                                color={inspectResult.detectedTemplate === 'custom' ? 'blue' : 'emerald'}
                                                variant="filled"
                                                leftSection={<Check size={12} />}
                                            >
                                                {inspectResult.detectedTemplateLabel}
                                            </Badge>
                                            <Text size="sm" fw={600}>{inspectResult.fileName}</Text>
                                        </Group>
                                        <Text size="xs" c="dimmed">
                                            {inspectResult.sheets.length} aba(s) visível(eis) encontrada(s)
                                        </Text>
                                    </Group>

                                    <Group gap={6} wrap="wrap">
                                        {inspectResult.sheets.map((s) => (
                                            <Badge key={s.name} variant="light" color="gray" radius="sm">
                                                {s.name} ({s.rows.length} linhas preenchidas)
                                            </Badge>
                                        ))}
                                    </Group>

                                    <Group justify="flex-end" mt="xs">
                                        <Button
                                            color="emerald"
                                            rightSection={<ArrowRight size={16} />}
                                            onClick={() => setActiveStep(1)}
                                        >
                                            Continuar para Match de Insumos
                                        </Button>
                                    </Group>
                                </Stack>
                            </Card>
                        )}
                    </Stack>
                </Card>
            )}

            {/* STEP 2: Products Match */}
            {activeStep === 1 && inspectResult && (
                <Stack gap="md">
                    <Card withBorder radius="md" p="md">
                        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                            <Switch
                                color="emerald"
                                size="md"
                                label="Importar insumos desta planilha"
                                description="Desative caso já tenha cadastrado todos os insumos manualmente no Preciffica."
                                checked={importProductsEnabled}
                                onChange={(e) => setImportProductsEnabled(e.currentTarget.checked)}
                            />
                            <Group gap="xs">
                                <Button variant="default" leftSection={<ArrowLeft size={15} />} onClick={() => setActiveStep(0)}>
                                    Voltar
                                </Button>
                                <Button
                                    color="emerald"
                                    rightSection={<ArrowRight size={15} />}
                                    disabled={
                                        importProductsEnabled &&
                                        (!productsMapping.nameColumn ||
                                            !productsMapping.packageQuantityColumn ||
                                            !productsMapping.priceColumn)
                                    }
                                    onClick={() => setActiveStep(2)}
                                >
                                    Próximo: Receitas
                                </Button>
                            </Group>
                        </Group>
                    </Card>

                    {importProductsEnabled && (
                        <Grid>
                            <Grid.Col span={{ base: 12, md: 4 }}>
                                <Card withBorder radius="md" p="md">
                                    <Stack gap="sm">
                                        <Text fw={700} size="sm">1. Aba e Linha Inicial</Text>
                                        <ResponsiveSelect
                                            label="Aba de Insumos"
                                            data={sheetOptions}
                                            value={productsMapping.sheetName}
                                            onChange={(val) =>
                                                setProductsMapping((prev) => ({
                                                    ...prev,
                                                    sheetName: val || inspectResult.sheets[0]?.name || '',
                                                }))
                                            }
                                        />
                                        <NumberInput
                                            label="Linha onde começam os dados"
                                            description="Pule os títulos/cabeçalhos acima desta linha."
                                            min={1}
                                            max={400}
                                            value={productsMapping.startRow}
                                            onChange={(v) =>
                                                setProductsMapping((prev) => ({
                                                    ...prev,
                                                    startRow: Math.max(1, Number(v) || 1),
                                                }))
                                            }
                                        />

                                        <Divider my={4} />
                                        <Text fw={700} size="sm">2. Clique no campo e clique na coluna</Text>

                                        {(Object.keys(PRODUCT_TARGET_META) as ProductFieldTarget[]).map((fieldKey) => {
                                            const meta = PRODUCT_TARGET_META[fieldKey];
                                            const selectedCol =
                                                fieldKey === 'name'
                                                    ? productsMapping.nameColumn
                                                    : fieldKey === 'packageQuantity'
                                                        ? productsMapping.packageQuantityColumn
                                                        : fieldKey === 'price'
                                                            ? productsMapping.priceColumn
                                                            : fieldKey === 'unit'
                                                                ? productsMapping.unitColumn
                                                                : productsMapping.supplierColumn;
                                            const isArmed = activeProductTarget === fieldKey;

                                            return (
                                                <Box
                                                    key={fieldKey}
                                                    p="xs"
                                                    onClick={() => setActiveProductTarget(fieldKey)}
                                                    style={{
                                                        borderRadius: 10,
                                                        border: isArmed
                                                            ? `2px solid ${meta.color}`
                                                            : '1px solid #e2e8f0',
                                                        backgroundColor: isArmed ? `${meta.color}12` : '#ffffff',
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    <Group justify="space-between" wrap="nowrap" gap="xs">
                                                        <Box style={{ minWidth: 0 }}>
                                                            <Text size="xs" fw={700} c={meta.color}>
                                                                {meta.label} {meta.required ? '*' : ''}
                                                            </Text>
                                                            <Text fz={11} c="dimmed">
                                                                {selectedCol
                                                                    ? `Coluna ${selectedCol} vinculada`
                                                                    : isArmed
                                                                        ? 'Clique em qualquer coluna na grade →'
                                                                        : 'Não vinculada'}
                                                            </Text>
                                                        </Box>
                                                        <Group gap={4} wrap="nowrap">
                                                            {selectedCol && (
                                                                <ActionIcon
                                                                    size="xs"
                                                                    variant="subtle"
                                                                    color="gray"
                                                                    aria-label={`Limpar ${meta.label}`}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setProductsMapping((prev) => ({
                                                                            ...prev,
                                                                            ...(fieldKey === 'name' ? { nameColumn: null } : {}),
                                                                            ...(fieldKey === 'packageQuantity' ? { packageQuantityColumn: null } : {}),
                                                                            ...(fieldKey === 'price' ? { priceColumn: null } : {}),
                                                                            ...(fieldKey === 'unit' ? { unitColumn: null } : {}),
                                                                            ...(fieldKey === 'supplier' ? { supplierColumn: null } : {}),
                                                                        }));
                                                                    }}
                                                                >
                                                                    <X size={12} />
                                                                </ActionIcon>
                                                            )}
                                                        </Group>
                                                    </Group>

                                                    {/* Mobile / fallback column selector */}
                                                    <Box mt={6} onClick={(e) => e.stopPropagation()}>
                                                        <ResponsiveSelect
                                                            size="xs"
                                                            placeholder="Selecionar coluna..."
                                                            clearable
                                                            data={productColumnOptions}
                                                            value={selectedCol || null}
                                                            onChange={(val) =>
                                                                setProductsMapping((prev) => ({
                                                                    ...prev,
                                                                    ...(fieldKey === 'name' ? { nameColumn: val || null } : {}),
                                                                    ...(fieldKey === 'packageQuantity' ? { packageQuantityColumn: val || null } : {}),
                                                                    ...(fieldKey === 'price' ? { priceColumn: val || null } : {}),
                                                                    ...(fieldKey === 'unit' ? { unitColumn: val || null } : {}),
                                                                    ...(fieldKey === 'supplier' ? { supplierColumn: val || null } : {}),
                                                                }))
                                                            }
                                                        />
                                                    </Box>
                                                </Box>
                                            );
                                        })}

                                        {!productsMapping.unitColumn && (
                                            <ResponsiveSelect
                                                label="Sem coluna de Unidade na planilha?"
                                                description="Você também poderá ajustar item a item na revisão."
                                                data={[
                                                    { value: 'auto', label: 'Inferir (qtd = 1 → un, demais → g)' },
                                                    { value: 'g', label: 'Definir todos como g' },
                                                    { value: 'ml', label: 'Definir todos como ml' },
                                                    { value: 'un', label: 'Definir todos como un' },
                                                ]}
                                                value={unitInferenceMode}
                                                onChange={(v) => setUnitInferenceMode((v as 'auto' | ProductUnitOption) || 'auto')}
                                            />
                                        )}
                                    </Stack>
                                </Card>
                            </Grid.Col>

                            <Grid.Col span={{ base: 12, md: 8 }}>
                                <Card withBorder radius="md" p="md">
                                    <Stack gap="xs">
                                        <Group justify="space-between" wrap="wrap">
                                            <Text fw={700} size="sm">
                                                Prévia da Aba: {productsMapping.sheetName || '-'}
                                            </Text>
                                            <Badge color="emerald" variant="light">
                                                Modo clique ativo: {PRODUCT_TARGET_META[activeProductTarget].label}
                                            </Badge>
                                        </Group>
                                        {activeProductsSheet ? (
                                            <SpreadsheetGrid
                                                sheet={activeProductsSheet}
                                                mode="column"
                                                startRow={productsMapping.startRow}
                                                mappedColumns={productMappedColumns}
                                                onSelectColumn={handleProductColumnSelect}
                                            />
                                        ) : (
                                            <Text size="sm" c="dimmed">Selecione uma aba para visualizar.</Text>
                                        )}
                                    </Stack>
                                </Card>
                            </Grid.Col>
                        </Grid>
                    )}
                </Stack>
            )}

            {/* STEP 3: Recipes & Global Settings Match */}
            {activeStep === 2 && inspectResult && (
                <Stack gap="md">
                    <Card withBorder radius="md" p="md">
                        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                            <Switch
                                color="emerald"
                                size="md"
                                label="Importar receitas desta planilha"
                                description="Mapeie 1 aba modelo e o sistema aplica automaticamente nas demais abas marcadas."
                                checked={importRecipesEnabled}
                                onChange={(e) => setImportRecipesEnabled(e.currentTarget.checked)}
                            />
                            <Group gap="xs">
                                <Button variant="default" leftSection={<ArrowLeft size={15} />} onClick={() => setActiveStep(1)}>
                                    Voltar
                                </Button>
                                <Button color="emerald" rightSection={<ArrowRight size={15} />} onClick={buildDraftsAndGoToReview}>
                                    Próximo: Revisão Final
                                </Button>
                            </Group>
                        </Group>
                    </Card>

                    {importRecipesEnabled && (
                        <Grid>
                            <Grid.Col span={{ base: 12, md: 5 }}>
                                <Stack gap="sm">
                                    <Card withBorder radius="md" p="md">
                                        <Stack gap="xs">
                                            <Text fw={700} size="sm">1. Quais abas são receitas?</Text>
                                            <Group gap="xs" wrap="wrap">
                                                {inspectResult.sheets.map((s) => {
                                                    const checked = recipesMapping.sheetNames.includes(s.name);
                                                    return (
                                                        <Checkbox
                                                            key={s.name}
                                                            size="xs"
                                                            color="emerald"
                                                            label={s.name}
                                                            checked={checked}
                                                            onChange={(e) => {
                                                                const isChecked = e.currentTarget.checked;
                                                                setRecipesMapping((prev) => {
                                                                    const next = isChecked
                                                                        ? [...prev.sheetNames, s.name]
                                                                        : prev.sheetNames.filter((n) => n !== s.name);
                                                                    const nextTemplate =
                                                                        prev.templateSheetName && next.includes(prev.templateSheetName)
                                                                            ? prev.templateSheetName
                                                                            : next[0] || '';
                                                                    return {
                                                                        ...prev,
                                                                        sheetNames: next,
                                                                        templateSheetName: nextTemplate,
                                                                    };
                                                                });
                                                            }}
                                                        />
                                                    );
                                                })}
                                            </Group>
                                            {recipesMapping.sheetNames.length > 0 && (
                                                <ResponsiveSelect
                                                    label="Aba modelo para fazer o match visual"
                                                    data={recipesMapping.sheetNames.map((n) => ({ value: n, label: n }))}
                                                    value={recipesMapping.templateSheetName || recipesMapping.sheetNames[0]}
                                                    onChange={(val) =>
                                                        setRecipesMapping((prev) => ({
                                                            ...prev,
                                                            templateSheetName: val || prev.sheetNames[0] || '',
                                                        }))
                                                    }
                                                />
                                            )}
                                        </Stack>
                                    </Card>

                                    <Card withBorder radius="md" p="md">
                                        <Stack gap="xs">
                                            <Text fw={700} size="sm">2. Tabela de Ingredientes (clique nas colunas)</Text>
                                            <Group grow>
                                                <NumberInput
                                                    size="xs"
                                                    label="Linha inicial"
                                                    min={1}
                                                    value={recipesMapping.ingredientsStartRow}
                                                    onChange={(v) =>
                                                        setRecipesMapping((prev) => ({
                                                            ...prev,
                                                            ingredientsStartRow: Math.max(1, Number(v) || 1),
                                                        }))
                                                    }
                                                />
                                                <NumberInput
                                                    size="xs"
                                                    label="Linha final (opcional)"
                                                    placeholder="Ex: 54"
                                                    min={1}
                                                    value={recipesMapping.ingredientsEndRow ?? ''}
                                                    onChange={(v) =>
                                                        setRecipesMapping((prev) => ({
                                                            ...prev,
                                                            ingredientsEndRow: v === '' ? null : Math.max(1, Number(v)),
                                                        }))
                                                    }
                                                />
                                            </Group>
                                            <SimpleGrid cols={2} spacing="xs">
                                                <Button
                                                    size="xs"
                                                    variant={activeRecipeTarget === 'ingredientName' ? 'filled' : 'light'}
                                                    color="emerald"
                                                    onClick={() => setActiveRecipeTarget('ingredientName')}
                                                >
                                                    Insumo: {recipesMapping.ingredientNameColumn || 'Clicar'}
                                                </Button>
                                                <Button
                                                    size="xs"
                                                    variant={activeRecipeTarget === 'ingredientQty' ? 'filled' : 'light'}
                                                    color="blue"
                                                    onClick={() => setActiveRecipeTarget('ingredientQty')}
                                                >
                                                    Qtd. Usada: {recipesMapping.ingredientQuantityColumn || 'Clicar'}
                                                </Button>
                                            </SimpleGrid>
                                            <SimpleGrid cols={2} spacing="xs">
                                                <ResponsiveSelect
                                                    size="xs"
                                                    placeholder="Coluna Insumo"
                                                    clearable
                                                    data={recipeColumnOptions}
                                                    value={recipesMapping.ingredientNameColumn || null}
                                                    onChange={(v) =>
                                                        setRecipesMapping((prev) => ({ ...prev, ingredientNameColumn: v || null }))
                                                    }
                                                />
                                                <ResponsiveSelect
                                                    size="xs"
                                                    placeholder="Coluna Qtd."
                                                    clearable
                                                    data={recipeColumnOptions}
                                                    value={recipesMapping.ingredientQuantityColumn || null}
                                                    onChange={(v) =>
                                                        setRecipesMapping((prev) => ({ ...prev, ingredientQuantityColumn: v || null }))
                                                    }
                                                />
                                            </SimpleGrid>
                                        </Stack>
                                    </Card>

                                    <Card withBorder radius="md" p="md">
                                        <Stack gap="xs">
                                            <Text fw={700} size="sm">3. Parâmetros (clique na célula ou use padrão)</Text>
                                            <Switch
                                                size="xs"
                                                color="emerald"
                                                label="Usar nome da aba como Nome da Receita"
                                                checked={recipesMapping.useSheetNameAsRecipeName}
                                                onChange={(e) =>
                                                    setRecipesMapping((prev) => ({
                                                        ...prev,
                                                        useSheetNameAsRecipeName: e.currentTarget.checked,
                                                    }))
                                                }
                                            />

                                            {!recipesMapping.useSheetNameAsRecipeName && (
                                                <Button
                                                    size="xs"
                                                    variant={activeRecipeTarget === 'recipeName' ? 'filled' : 'outline'}
                                                    color="emerald"
                                                    justify="space-between"
                                                    onClick={() => setActiveRecipeTarget('recipeName')}
                                                >
                                                    <span>Nome da Receita</span>
                                                    <span>{previewCellLabel(recipesMapping.nameCell)}</span>
                                                </Button>
                                            )}

                                            {(
                                                [
                                                    { key: 'fixedCosts', label: 'Custos Fixos/Var. (%)', cell: recipesMapping.fixedCostsCell, color: 'orange', fallbackKey: 'fixedCostsPercentage' },
                                                    { key: 'profit', label: 'Lucro Geral (%)', cell: recipesMapping.profitCell, color: 'violet', fallbackKey: 'profitPercentage' },
                                                    { key: 'yield', label: 'Rendimento', cell: recipesMapping.yieldCell, color: 'cyan', fallbackKey: 'yield' },
                                                    { key: 'cardFee', label: 'Taxa Cartão (%)', cell: recipesMapping.cardFeeCell, color: 'yellow', fallbackKey: 'cardFeePercentage' },
                                                    { key: 'platformFee', label: 'Taxa Plataforma (%)', cell: recipesMapping.platformFeeCell, color: 'pink', fallbackKey: 'platformFeePercentage' },
                                                ] as const
                                            ).map((item) => (
                                                <Group key={item.key} gap={6} wrap="nowrap">
                                                    <Button
                                                        size="xs"
                                                        style={{ flex: 1 }}
                                                        variant={activeRecipeTarget === item.key ? 'filled' : 'outline'}
                                                        color={item.color}
                                                        justify="space-between"
                                                        onClick={() => setActiveRecipeTarget(item.key)}
                                                    >
                                                        <span>{item.label}</span>
                                                        <span>{item.cell || 'Clicar célula'}</span>
                                                    </Button>
                                                    <NumberInput
                                                        size="xs"
                                                        w={84}
                                                        placeholder="Padrão"
                                                        decimalSeparator=","
                                                        allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                        min={item.key === 'yield' ? 1 : 0}
                                                        value={recipeManualDefaults[item.fallbackKey]}
                                                        onChange={(v) =>
                                                            setRecipeManualDefaults((prev) => ({
                                                                ...prev,
                                                                [item.fallbackKey]: Number(v) || 0,
                                                            }))
                                                        }
                                                    />
                                                </Group>
                                            ))}

                                            <Divider my={2} label="Divisão Global de Lucro (opcional)" labelPosition="left" />
                                            <SimpleGrid cols={2} spacing="xs">
                                                <Button
                                                    size="xs"
                                                    variant={activeRecipeTarget === 'companyProfit' ? 'filled' : 'outline'}
                                                    color="teal"
                                                    onClick={() => setActiveRecipeTarget('companyProfit')}
                                                >
                                                    Empresa %: {companyProfitCell || 'Clicar'}
                                                </Button>
                                                <Button
                                                    size="xs"
                                                    variant={activeRecipeTarget === 'salaryProfit' ? 'filled' : 'outline'}
                                                    color="teal"
                                                    onClick={() => setActiveRecipeTarget('salaryProfit')}
                                                >
                                                    Salário %: {salaryProfitCell || 'Clicar'}
                                                </Button>
                                            </SimpleGrid>
                                        </Stack>
                                    </Card>
                                </Stack>
                            </Grid.Col>

                            <Grid.Col span={{ base: 12, md: 7 }}>
                                <Card withBorder radius="md" p="md">
                                    <Stack gap="xs">
                                        <Group justify="space-between" wrap="wrap">
                                            <Text fw={700} size="sm">
                                                Aba Modelo: {activeTemplateRecipeSheet?.name || '-'}
                                            </Text>
                                            <Badge color={recipeGridMode === 'column' ? 'blue' : 'emerald'} variant="light">
                                                {recipeGridMode === 'column'
                                                    ? 'Clique na COLUNA desejada'
                                                    : 'Clique na CÉLULA desejada'}
                                            </Badge>
                                        </Group>
                                        {activeTemplateRecipeSheet ? (
                                            <SpreadsheetGrid
                                                sheet={activeTemplateRecipeSheet}
                                                mode={recipeGridMode}
                                                startRow={recipesMapping.ingredientsStartRow}
                                                endRow={recipesMapping.ingredientsEndRow}
                                                mappedColumns={recipeMappedColumns}
                                                mappedCells={recipeMappedCells}
                                                onSelectColumn={handleRecipeColumnSelect}
                                                onSelectCell={handleRecipeCellSelect}
                                            />
                                        ) : (
                                            <Text size="sm" c="dimmed">Selecione ao menos uma aba de receita.</Text>
                                        )}
                                    </Stack>
                                </Card>
                            </Grid.Col>
                        </Grid>
                    )}
                </Stack>
            )}

            {/* STEP 4: Final Review & Confirm */}
            {activeStep === 3 && (
                <Stack gap="md">
                    <Card withBorder radius="md" p="md">
                        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                            <Group gap="xs" wrap="wrap">
                                <Badge color="emerald" size="lg" variant="light">
                                    {draftProducts.length} insumo(s)
                                </Badge>
                                <Badge color="blue" size="lg" variant="light">
                                    {draftRecipes.length} receita(s)
                                </Badge>
                                {missingIngredientCount > 0 && (
                                    <Badge color="yellow" size="lg" variant="light">
                                        {missingIngredientCount} vínculo(s) não encontrado(s)
                                    </Badge>
                                )}
                            </Group>

                            <Group gap="xs">
                                <Button variant="default" leftSection={<ArrowLeft size={15} />} onClick={() => setActiveStep(2)} disabled={confirming}>
                                    Voltar
                                </Button>
                                <Button
                                    color="emerald"
                                    leftSection={<Check size={16} />}
                                    loading={confirming}
                                    disabled={
                                        (draftProducts.length === 0 && draftRecipes.length === 0 && !applyGlobalSettings) ||
                                        (applyGlobalSettings && !isGlobalSplitValid)
                                    }
                                    onClick={handleConfirmImport}
                                >
                                    Confirmar Importação
                                </Button>
                            </Group>
                        </Group>
                    </Card>

                    <Tabs defaultValue={draftRecipes.length > 0 ? 'recipes' : 'products'} color="emerald">
                        <Tabs.List mb="md">
                            <Tabs.Tab value="products" leftSection={<Package size={15} />}>
                                Insumos ({draftProducts.length})
                            </Tabs.Tab>
                            <Tabs.Tab value="recipes" leftSection={<ChefHat size={15} />}>
                                Receitas ({draftRecipes.length})
                            </Tabs.Tab>
                            <Tabs.Tab value="settings" leftSection={<Sliders size={15} />}>
                                Configurações Globais
                            </Tabs.Tab>
                        </Tabs.List>

                        <Tabs.Panel value="products">
                            <Card withBorder radius="md" p="md">
                                <Stack gap="md">
                                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                                        <Box>
                                            <Text fw={700} size="sm">Se algum insumo já existir na sua conta:</Text>
                                            <Text size="xs" c="dimmed">Escolha entre manter seus preços atuais ou sobrescrever com os da planilha.</Text>
                                        </Box>
                                        <SegmentedControl
                                            value={duplicateProductStrategy}
                                            onChange={(v) => setDuplicateProductStrategy((v as 'skip' | 'updatePrice') || 'skip')}
                                            data={[
                                                { value: 'skip', label: 'Pular existentes' },
                                                { value: 'updatePrice', label: 'Atualizar preço e embalagem' },
                                            ]}
                                        />
                                    </Group>

                                    {draftProducts.length === 0 ? (
                                        <Text size="sm" c="dimmed">Nenhum insumo selecionado para importação.</Text>
                                    ) : (
                                        <Box style={{ overflowX: 'auto' }}>
                                            <Table striped highlightOnHover withTableBorder miw={720}>
                                                <Table.Thead>
                                                    <Table.Tr>
                                                        <Table.Th>Nome</Table.Th>
                                                        <Table.Th w={110}>Qtd. Emb.</Table.Th>
                                                        <Table.Th w={135}>Unidade</Table.Th>
                                                        <Table.Th w={115}>Peso/un (g)</Table.Th>
                                                        <Table.Th w={120}>Preço (R$)</Table.Th>
                                                        <Table.Th w={160}>Fornecedor</Table.Th>
                                                        <Table.Th w={50}></Table.Th>
                                                    </Table.Tr>
                                                </Table.Thead>
                                                <Table.Tbody>
                                                    {draftProducts.map((prod) => (
                                                        <Table.Tr key={prod.localId}>
                                                            <Table.Td>
                                                                <Group gap={6} wrap="nowrap">
                                                                    <TextInput
                                                                        size="xs"
                                                                        style={{ flex: 1 }}
                                                                        value={prod.name}
                                                                        onChange={(e) => {
                                                                            const val = e.currentTarget.value;
                                                                            setDraftProducts((prev) =>
                                                                                prev.map((x) => (x.localId === prod.localId ? { ...x, name: val } : x))
                                                                            );
                                                                        }}
                                                                    />
                                                                    {prod.isDuplicate && (
                                                                        <Badge size="xs" color="yellow" variant="light">
                                                                            Já existe
                                                                        </Badge>
                                                                    )}
                                                                </Group>
                                                            </Table.Td>
                                                            <Table.Td>
                                                                <NumberInput
                                                                    size="xs"
                                                                    min={1}
                                                                    allowDecimal={false}
                                                                    value={prod.packageQuantity}
                                                                    onChange={(v) =>
                                                                        setDraftProducts((prev) =>
                                                                            prev.map((x) =>
                                                                                x.localId === prod.localId
                                                                                    ? { ...x, packageQuantity: Math.max(1, Number(v) || 1) }
                                                                                    : x
                                                                            )
                                                                        )
                                                                    }
                                                                />
                                                            </Table.Td>
                                                            <Table.Td>
                                                                <ResponsiveSelect
                                                                    size="xs"
                                                                    data={UNIT_OPTIONS}
                                                                    value={prod.unit}
                                                                    onChange={(v) =>
                                                                        setDraftProducts((prev) =>
                                                                            prev.map((x) =>
                                                                                x.localId === prod.localId
                                                                                    ? {
                                                                                          ...x,
                                                                                          unit: (v as ProductUnitOption) || 'g',
                                                                                          unitWeightGrams:
                                                                                              v === 'un' ? x.unitWeightGrams ?? null : null,
                                                                                      }
                                                                                    : x
                                                                            )
                                                                        )
                                                                    }
                                                                />
                                                            </Table.Td>
                                                            <Table.Td>
                                                                {prod.unit === 'un' ? (
                                                                    <NumberInput
                                                                        size="xs"
                                                                        min={0}
                                                                        placeholder="Ex: 55"
                                                                        decimalSeparator=","
                                                                        allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                                        value={prod.unitWeightGrams ?? ''}
                                                                        onChange={(v) =>
                                                                            setDraftProducts((prev) =>
                                                                                prev.map((x) =>
                                                                                    x.localId === prod.localId
                                                                                        ? {
                                                                                              ...x,
                                                                                              unitWeightGrams:
                                                                                                  v === '' ? null : Math.max(0, Number(v) || 0),
                                                                                          }
                                                                                        : x
                                                                                )
                                                                            )
                                                                        }
                                                                    />
                                                                ) : (
                                                                    <Text size="xs" c="dimmed" ta="center">—</Text>
                                                                )}
                                                            </Table.Td>
                                                            <Table.Td>
                                                                <NumberInput
                                                                    size="xs"
                                                                    min={0}
                                                                    decimalScale={2}
                                                                    decimalSeparator=","
                                                                    allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                                    value={prod.price}
                                                                    onChange={(v) =>
                                                                        setDraftProducts((prev) =>
                                                                            prev.map((x) =>
                                                                                x.localId === prod.localId
                                                                                    ? { ...x, price: Math.max(0, Number(v) || 0) }
                                                                                    : x
                                                                            )
                                                                        )
                                                                    }
                                                                />
                                                            </Table.Td>
                                                            <Table.Td>
                                                                <TextInput
                                                                    size="xs"
                                                                    placeholder="Opcional"
                                                                    value={prod.supplier || ''}
                                                                    onChange={(e) => {
                                                                        const val = e.currentTarget.value;
                                                                        setDraftProducts((prev) =>
                                                                            prev.map((x) => (x.localId === prod.localId ? { ...x, supplier: val } : x))
                                                                        );
                                                                    }}
                                                                />
                                                            </Table.Td>
                                                            <Table.Td>
                                                                <ActionIcon
                                                                    size="sm"
                                                                    color="red"
                                                                    variant="subtle"
                                                                    aria-label="Remover insumo"
                                                                    onClick={() =>
                                                                        setDraftProducts((prev) => prev.filter((x) => x.localId !== prod.localId))
                                                                    }
                                                                >
                                                                    <Trash2 size={14} />
                                                                </ActionIcon>
                                                            </Table.Td>
                                                        </Table.Tr>
                                                    ))}
                                                </Table.Tbody>
                                            </Table>
                                        </Box>
                                    )}
                                </Stack>
                            </Card>
                        </Tabs.Panel>

                        <Tabs.Panel value="recipes">
                            <Stack gap="md">
                                <Card withBorder radius="md" p="md">
                                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                                        <Box>
                                            <Text fw={700} size="sm">Se alguma receita já existir com o mesmo nome:</Text>
                                            <Text size="xs" c="dimmed">Escolha entre ignorar ou importar uma cópia com sufixo (Importada).</Text>
                                        </Box>
                                        <SegmentedControl
                                            value={duplicateRecipeStrategy}
                                            onChange={(v) => setDuplicateRecipeStrategy((v as 'skip' | 'createCopy') || 'skip')}
                                            data={[
                                                { value: 'skip', label: 'Pular existentes' },
                                                { value: 'createCopy', label: 'Criar cópia (Importada)' },
                                            ]}
                                        />
                                    </Group>
                                </Card>

                                {draftRecipes.length === 0 ? (
                                    <Card withBorder radius="md" p="md">
                                        <Text size="sm" c="dimmed">Nenhuma receita selecionada para importação.</Text>
                                    </Card>
                                ) : (
                                    draftRecipes.map((rec) => (
                                        <Card key={rec.localId} withBorder radius="md" p="md">
                                            <Stack gap="sm">
                                                <Group justify="space-between" align="center" wrap="wrap">
                                                    <Group gap="xs">
                                                        <Badge variant="outline" color="gray">Aba: {rec.sourceSheetName}</Badge>
                                                        {rec.isDuplicate && (
                                                            <Badge color="yellow" variant="light">Nome já existe na conta</Badge>
                                                        )}
                                                    </Group>
                                                    <Button
                                                        size="compact-xs"
                                                        color="red"
                                                        variant="subtle"
                                                        leftSection={<Trash2 size={13} />}
                                                        onClick={() =>
                                                            setDraftRecipes((prev) => prev.filter((x) => x.localId !== rec.localId))
                                                        }
                                                    >
                                                        Remover receita
                                                    </Button>
                                                </Group>

                                                <SimpleGrid cols={{ base: 1, sm: 3, md: 6 }} spacing="xs">
                                                    <TextInput
                                                        size="xs"
                                                        label="Nome da Receita"
                                                        value={rec.name}
                                                        onChange={(e) => {
                                                            const val = e.currentTarget.value;
                                                            setDraftRecipes((prev) =>
                                                                prev.map((x) => (x.localId === rec.localId ? { ...x, name: val } : x))
                                                            );
                                                        }}
                                                    />
                                                    <TextInput
                                                        size="xs"
                                                        label="Categoria (opcional)"
                                                        value={rec.category}
                                                        onChange={(e) => {
                                                            const val = e.currentTarget.value;
                                                            setDraftRecipes((prev) =>
                                                                prev.map((x) => (x.localId === rec.localId ? { ...x, category: val } : x))
                                                            );
                                                        }}
                                                    />
                                                    <NumberInput
                                                        size="xs"
                                                        label="Rendimento"
                                                        min={1}
                                                        value={rec.yield}
                                                        onChange={(v) =>
                                                            setDraftRecipes((prev) =>
                                                                prev.map((x) =>
                                                                    x.localId === rec.localId ? { ...x, yield: Math.max(1, Number(v) || 1) } : x
                                                                )
                                                            )
                                                        }
                                                    />
                                                    <NumberInput
                                                        size="xs"
                                                        label="Custos Fixos (%)"
                                                        min={0}
                                                        decimalSeparator=","
                                                        allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                        value={rec.fixedCostsPercentage}
                                                        onChange={(v) =>
                                                            setDraftRecipes((prev) =>
                                                                prev.map((x) =>
                                                                    x.localId === rec.localId
                                                                        ? { ...x, fixedCostsPercentage: Math.max(0, Number(v) || 0) }
                                                                        : x
                                                                )
                                                            )
                                                        }
                                                    />
                                                    <NumberInput
                                                        size="xs"
                                                        label="Lucro Geral (%)"
                                                        min={0}
                                                        decimalSeparator=","
                                                        allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                        value={rec.profitPercentage}
                                                        onChange={(v) =>
                                                            setDraftRecipes((prev) =>
                                                                prev.map((x) =>
                                                                    x.localId === rec.localId
                                                                        ? { ...x, profitPercentage: Math.max(0, Number(v) || 0) }
                                                                        : x
                                                                )
                                                            )
                                                        }
                                                    />
                                                    <NumberInput
                                                        size="xs"
                                                        label="Tx Cartão / App (%)"
                                                        min={0}
                                                        max={99.99}
                                                        decimalSeparator=","
                                                        allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                        value={rec.cardFeePercentage}
                                                        onChange={(v) => {
                                                            const fee = Math.max(0, Math.min(99.99, Number(v) || 0));
                                                            setDraftRecipes((prev) =>
                                                                prev.map((x) =>
                                                                    x.localId === rec.localId
                                                                        ? { ...x, cardFeePercentage: fee, platformFeePercentage: fee }
                                                                        : x
                                                                )
                                                            );
                                                        }}
                                                    />
                                                </SimpleGrid>

                                                <Box style={{ overflowX: 'auto' }}>
                                                    <Table withTableBorder fz="xs" miw={480}>
                                                        <Table.Thead>
                                                            <Table.Tr>
                                                                <Table.Th>Insumo vinculado</Table.Th>
                                                                <Table.Th w={130}>Qtd. usada</Table.Th>
                                                                <Table.Th w={44}></Table.Th>
                                                            </Table.Tr>
                                                        </Table.Thead>
                                                        <Table.Tbody>
                                                            {rec.ingredients.map((ing) => (
                                                                <Table.Tr key={ing.localId}>
                                                                    <Table.Td>
                                                                        <Group gap={6} wrap="wrap">
                                                                            <Text size="xs" fw={600}>{ing.productName}</Text>
                                                                            {ing.occurrences > 1 && (
                                                                                <Badge size="xs" color="blue" variant="light">
                                                                                    Somado ({ing.occurrences}x)
                                                                                </Badge>
                                                                            )}
                                                                            {ing.isMissingProduct && (
                                                                                <Badge size="xs" color="red" variant="light">
                                                                                    Insumo não encontrado
                                                                                </Badge>
                                                                            )}
                                                                        </Group>
                                                                    </Table.Td>
                                                                    <Table.Td>
                                                                        <NumberInput
                                                                            size="xs"
                                                                            min={0.01}
                                                                            decimalSeparator=","
                                                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                                            value={ing.quantityUsed}
                                                                            onChange={(v) =>
                                                                                setDraftRecipes((prev) =>
                                                                                    prev.map((x) =>
                                                                                        x.localId === rec.localId
                                                                                            ? {
                                                                                                  ...x,
                                                                                                  ingredients: x.ingredients.map((item) =>
                                                                                                      item.localId === ing.localId
                                                                                                          ? { ...item, quantityUsed: Number(v) || 0 }
                                                                                                          : item
                                                                                                  ),
                                                                                              }
                                                                                            : x
                                                                                    )
                                                                                )
                                                                            }
                                                                        />
                                                                    </Table.Td>
                                                                    <Table.Td>
                                                                        <ActionIcon
                                                                            size="xs"
                                                                            color="red"
                                                                            variant="subtle"
                                                                            aria-label="Remover ingrediente"
                                                                            onClick={() =>
                                                                                setDraftRecipes((prev) =>
                                                                                    prev.map((x) =>
                                                                                        x.localId === rec.localId
                                                                                            ? {
                                                                                                  ...x,
                                                                                                  ingredients: x.ingredients.filter(
                                                                                                      (item) => item.localId !== ing.localId
                                                                                                  ),
                                                                                              }
                                                                                            : x
                                                                                    )
                                                                                )
                                                                            }
                                                                        >
                                                                            <X size={13} />
                                                                        </ActionIcon>
                                                                    </Table.Td>
                                                                </Table.Tr>
                                                            ))}
                                                        </Table.Tbody>
                                                    </Table>
                                                </Box>
                                            </Stack>
                                        </Card>
                                    ))
                                )}
                            </Stack>
                        </Tabs.Panel>

                        <Tabs.Panel value="settings">
                            <Card withBorder radius="md" p="md">
                                <Stack gap="md">
                                    <Checkbox
                                        color="emerald"
                                        label="Aplicar divisão global de lucro (Empresa / Salário) sugerida pela planilha"
                                        description="Se desmarcado, suas configurações financeiras atuais permanecem intactas."
                                        checked={applyGlobalSettings}
                                        onChange={(e) => setApplyGlobalSettings(e.currentTarget.checked)}
                                    />

                                    {applyGlobalSettings && (
                                        <Stack gap="sm">
                                            {!isGlobalSplitValid && (
                                                <Alert color="red" icon={<Info size={16} />}>
                                                    A soma precisa ser exatamente 100% (atual: {companyProfitPct + salaryProfitPct}%).
                                                </Alert>
                                            )}
                                            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm" maw={420}>
                                                <NumberInput
                                                    label="Lucro da Empresa (%)"
                                                    min={0}
                                                    max={100}
                                                    decimalSeparator=","
                                                    allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                    value={companyProfitPct}
                                                    onChange={(v) => setCompanyProfitPct(Number(v) || 0)}
                                                />
                                                <NumberInput
                                                    label="Lucro Salário (%)"
                                                    min={0}
                                                    max={100}
                                                    decimalSeparator=","
                                                    allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                    value={salaryProfitPct}
                                                    onChange={(v) => setSalaryProfitPct(Number(v) || 0)}
                                                />
                                            </SimpleGrid>
                                        </Stack>
                                    )}
                                </Stack>
                            </Card>
                        </Tabs.Panel>
                    </Tabs>
                </Stack>
            )}
        </Stack>
    );
}
