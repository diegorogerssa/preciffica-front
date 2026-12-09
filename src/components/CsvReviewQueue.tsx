import { useMemo, useState } from 'react';
import {
    Alert,
    Badge,
    Box,
    Button,
    Card,
    Checkbox,
    Group,
    NumberInput,
    Paper,
    Select,
    Stack,
    Switch,
    Tabs,
    Text,
    TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { AlertTriangle, Check, CheckCircle2, Trash2 } from 'lucide-react';
import {
    api,
    type BulkImportCashFlowItem,
    type ConfirmSpreadsheetImportResult,
    type CsvCashFlowReviewItem,
    type CsvInspectResult,
    type CsvProductReviewItem,
    type CsvRecipeReviewItem,
} from '../services/api';
import { DECIMAL_SEPARATORS, handleDecimalPaste, toNumeric } from '../utils/format';

type DuplicateResolution = 'overwrite' | 'keep_first' | 'rename';

interface EditableCsvProduct extends CsvProductReviewItem {
    ignored: boolean;
    duplicateAction?: DuplicateResolution;
}

interface EditableCsvRecipe extends CsvRecipeReviewItem {
    ignored: boolean;
    duplicateAction?: DuplicateResolution;
    nanConfirmed?: boolean;
}

interface EditableCsvCashFlow extends CsvCashFlowReviewItem {
    ignored: boolean;
}

interface CsvReviewQueueProps {
    csvResult: CsvInspectResult;
    onReset: () => void;
    onConfirmed: (result: ConfirmSpreadsheetImportResult) => void;
}

const UNIT_OPTIONS = [
    { value: 'g', label: 'g' },
    { value: 'ml', label: 'ml' },
    { value: 'un', label: 'un' },
];

const DUPLICATE_OPTIONS = [
    { value: 'overwrite', label: 'Sobrescrever' },
    { value: 'keep_first', label: 'Manter o primeiro' },
    { value: 'rename', label: 'Renomear' },
];

function isProductPending(item: EditableCsvProduct): boolean {
    if (item.ignored) return false;
    if (!item.name || !item.name.trim()) return true;
    if (item.packageQuantity == null || item.packageQuantity <= 0) return true;
    if (item.price == null || item.price < 0) return true;
    if (item.duplicateGroupKey && !item.duplicateAction) return true;
    return false;
}

function isRecipePending(item: EditableCsvRecipe): boolean {
    if (item.ignored) return false;
    if (!item.name || !item.name.trim()) return true;
    if (item.hasOriginalNaN && !item.nanConfirmed && item.cost == null) return true;
    if (item.duplicateGroupKey && !item.duplicateAction) return true;
    return false;
}

function isCashFlowPending(item: EditableCsvCashFlow): boolean {
    if (item.ignored) return false;
    if (!item.date || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return true;
    if (!item.description || !item.description.trim()) return true;
    return false;
}

export function CsvReviewQueue({ csvResult, onReset, onConfirmed }: CsvReviewQueueProps) {
    const [products, setProducts] = useState<EditableCsvProduct[]>(() =>
        csvResult.products.map((p) => ({ ...p, ignored: false }))
    );
    const [recipes, setRecipes] = useState<EditableCsvRecipe[]>(() =>
        csvResult.recipes.map((r) => ({ ...r, ignored: false }))
    );
    const [cashFlow, setCashFlow] = useState<EditableCsvCashFlow[]>(() =>
        csvResult.cashFlowEntries.map((c) => ({ ...c, ignored: false }))
    );
    const [onlyPending, setOnlyPending] = useState(false);
    const [confirming, setConfirming] = useState(false);

    const summary = useMemo(() => {
        const activeProducts = products.filter((p) => !p.ignored);
        const activeRecipes = recipes.filter((r) => !r.ignored);
        const activeCash = cashFlow.filter((c) => !c.ignored);

        const pendingProd = activeProducts.filter(isProductPending).length;
        const pendingRec = activeRecipes.filter(isRecipePending).length;
        const pendingCash = activeCash.filter(isCashFlowPending).length;

        const pendingCount = pendingProd + pendingRec + pendingCash;
        const totalActive = activeProducts.length + activeRecipes.length + activeCash.length;
        const readyCount = Math.max(0, totalActive - pendingCount);

        return { readyCount, pendingCount, pendingProd, pendingRec, pendingCash };
    }, [products, recipes, cashFlow]);

    const visibleProducts = useMemo(
        () => (onlyPending ? products.filter(isProductPending) : products),
        [products, onlyPending]
    );
    const visibleRecipes = useMemo(
        () => (onlyPending ? recipes.filter(isRecipePending) : recipes),
        [recipes, onlyPending]
    );
    const visibleCashFlow = useMemo(
        () => (onlyPending ? cashFlow.filter(isCashFlowPending) : cashFlow),
        [cashFlow, onlyPending]
    );

    const handleConfirm = async () => {
        if (summary.pendingCount > 0) return;

        setConfirming(true);
        try {
            const seenNames = new Map<string, number>();
            const preparedProducts = products
                .filter((p) => !p.ignored)
                .reduce<{
                    name: string;
                    packageQuantity: number;
                    price: number;
                    unit: string;
                }[]>((acc, p) => {
                    const baseName = (p.name || '').trim();
                    const key = baseName.toLowerCase();
                    const count = seenNames.get(key) || 0;
                    if (count > 0 && p.duplicateAction === 'keep_first') {
                        return acc;
                    }
                    let finalName = baseName;
                    if (count > 0 && p.duplicateAction === 'rename') {
                        finalName = `${baseName} (${count + 1})`;
                    }
                    seenNames.set(key, count + 1);
                    acc.push({
                        name: finalName,
                        packageQuantity: Math.max(1, Math.round(p.packageQuantity || 1)),
                        price: Number((p.price || 0).toFixed(2)),
                        unit: p.unit || 'g',
                    });
                    return acc;
                }, []);

            const seenRecipeNames = new Map<string, number>();
            const preparedRecipes = recipes
                .filter((r) => !r.ignored)
                .reduce<{
                    name: string;
                    yield: number;
                    fixedCostsPercentage: number;
                    variableCostsPercentage: number;
                    profitPercentage: number;
                    cardFeePercentage: number;
                    platformFeePercentage: number;
                    showInCatalog: boolean;
                    ingredients: { productName: string; quantityUsed: number }[];
                }[]>((acc, r) => {
                    const baseName = (r.name || '').trim();
                    const key = baseName.toLowerCase();
                    const count = seenRecipeNames.get(key) || 0;
                    if (count > 0 && r.duplicateAction === 'keep_first') {
                        return acc;
                    }
                    let finalName = baseName;
                    if (count > 0 && r.duplicateAction === 'rename') {
                        finalName = `${baseName} (${count + 1})`;
                    }
                    seenRecipeNames.set(key, count + 1);
                    acc.push({
                        name: finalName,
                        yield: r.yield && r.yield > 0 ? r.yield : 1,
                        fixedCostsPercentage: 0,
                        variableCostsPercentage: 0,
                        profitPercentage: 100,
                        cardFeePercentage: 2,
                        platformFeePercentage: 12,
                        showInCatalog: true,
                        ingredients: r.ingredients
                            .filter((ing) => Boolean(ing.productName?.trim()) && (ing.quantityUsed || 0) > 0)
                            .map((ing) => ({
                                productName: ing.productName!.trim(),
                                quantityUsed: ing.quantityUsed || 0,
                            })),
                    });
                    return acc;
                }, []);

            const res = await api.confirmSpreadsheetImport({
                duplicateProductStrategy: 'updatePrice',
                duplicateRecipeStrategy: 'createCopy',
                products: preparedProducts,
                recipes: preparedRecipes,
            });

            const preparedCashFlow: BulkImportCashFlowItem[] = [];
            for (const c of cashFlow) {
                if (c.ignored || !c.date || !c.description?.trim()) continue;
                const desc = c.description.trim();
                const cat = c.month?.trim() || null;
                if ((c.income || 0) > 0) {
                    preparedCashFlow.push({
                        date: c.date,
                        description: desc,
                        type: 'Entrada',
                        amount: c.income!,
                        category: cat,
                    });
                }
                if ((c.expense || 0) > 0) {
                    preparedCashFlow.push({
                        date: c.date,
                        description: desc,
                        type: 'Saida',
                        amount: c.expense!,
                        category: cat,
                    });
                }
            }

            let importedCashCount = 0;
            if (preparedCashFlow.length > 0) {
                const cfRes = await api.bulkImportCashFlow(preparedCashFlow);
                if (cfRes.isSuccess && cfRes.data) {
                    importedCashCount = cfRes.data.importedCount;
                }
            }

            if (res.isSuccess && res.data) {
                notifications.show({
                    title: 'Importação CSV concluída',
                    message:
                        importedCashCount > 0
                            ? `${res.message || 'Dados revisados importados!'} (${importedCashCount} lançamento(s) no fluxo de caixa)`
                            : res.message || 'Dados revisados importados com sucesso!',
                    color: 'emerald',
                });
                onConfirmed(res.data);
            } else {
                throw new Error(res.message || 'Erro ao confirmar importação.');
            }
        } catch (err) {
            notifications.show({
                title: 'Erro na importação',
                message: err instanceof Error ? err.message : 'Não foi possível finalizar a importação.',
                color: 'red',
            });
        } finally {
            setConfirming(false);
        }
    };

    return (
        <Card withBorder radius="md" p="lg">
            <Stack gap="md">
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                    <Box>
                        <Text fw={700} size="md">
                            Revisão Manual de CSV — {csvResult.fileName}
                        </Text>
                        <Group gap="xs" mt={4} wrap="wrap">
                            <Badge color="emerald" variant="light" leftSection={<CheckCircle2 size={12} />}>
                                {summary.readyCount} itens prontos
                            </Badge>
                            <Badge
                                color={summary.pendingCount > 0 ? 'orange' : 'gray'}
                                variant="light"
                                leftSection={<AlertTriangle size={12} />}
                            >
                                {summary.pendingCount} itens com pendência
                            </Badge>
                        </Group>
                    </Box>

                    <Group gap="sm" wrap="wrap">
                        <Switch
                            label="Mostrar apenas itens com pendência"
                            checked={onlyPending}
                            onChange={(e) => setOnlyPending(e.currentTarget.checked)}
                            color="orange"
                            size="xs"
                        />
                        <Button variant="default" size="xs" onClick={onReset}>
                            Trocar arquivo
                        </Button>
                    </Group>
                </Group>

                {csvResult.warnings.length > 0 && (
                    <Alert color="blue" variant="light" title="Avisos informativos da leitura">
                        <Stack gap={2}>
                            {csvResult.warnings.slice(0, 5).map((w, i) => (
                                <Text key={i} size="xs">{w}</Text>
                            ))}
                            {csvResult.warnings.length > 5 && (
                                <Text size="xs" c="dimmed">
                                    ...e mais {csvResult.warnings.length - 5} aviso(s).
                                </Text>
                            )}
                        </Stack>
                    </Alert>
                )}

                <Tabs defaultValue="products" color="emerald">
                    <Tabs.List mb="md" style={{ flexWrap: 'wrap', gap: 4 }}>
                        <Tabs.Tab value="products">
                            Insumos ({products.length})
                            {summary.pendingProd > 0 && (
                                <Badge size="xs" color="orange" ml={6}>{summary.pendingProd}</Badge>
                            )}
                        </Tabs.Tab>
                        <Tabs.Tab value="recipes">
                            Receitas ({recipes.length})
                            {summary.pendingRec > 0 && (
                                <Badge size="xs" color="orange" ml={6}>{summary.pendingRec}</Badge>
                            )}
                        </Tabs.Tab>
                        <Tabs.Tab value="cashflow">
                            Fluxo de Caixa ({cashFlow.length})
                            {summary.pendingCash > 0 && (
                                <Badge size="xs" color="orange" ml={6}>{summary.pendingCash}</Badge>
                            )}
                        </Tabs.Tab>
                    </Tabs.List>

                    <Tabs.Panel value="products">
                        <Stack gap="xs">
                            {visibleProducts.length === 0 ? (
                                <Text size="sm" c="dimmed" ta="center" py="md">
                                    Nenhum insumo para exibir neste filtro.
                                </Text>
                            ) : (
                                visibleProducts.map((item) => {
                                    const pending = isProductPending(item);
                                    const idx = products.findIndex((p) => p.rowNumber === item.rowNumber);
                                    return (
                                        <Paper
                                            key={`csv-prod-${item.rowNumber}`}
                                            withBorder
                                            radius="md"
                                            p="sm"
                                            bg={item.ignored ? '#f8fafc' : pending ? '#fff7ed' : '#ffffff'}
                                            style={{ opacity: item.ignored ? 0.65 : 1 }}
                                        >
                                            <Stack gap="xs">
                                                <Group justify="space-between" wrap="wrap" gap="xs">
                                                    <Group gap={6}>
                                                        <Badge size="xs" variant="light" color="gray">
                                                            Linha {item.rowNumber}
                                                        </Badge>
                                                        <Badge
                                                            size="xs"
                                                            color={item.ignored ? 'gray' : pending ? 'orange' : 'emerald'}
                                                        >
                                                            {item.ignored ? 'Ignorado' : pending ? 'PENDENTE_REVISAO' : 'Pronto'}
                                                        </Badge>
                                                    </Group>
                                                    <Checkbox
                                                        size="xs"
                                                        label="Ignorar linha"
                                                        checked={item.ignored}
                                                        onChange={(e) => {
                                                            const checked = e.currentTarget.checked;
                                                            setProducts((prev) =>
                                                                prev.map((p, i) => (i === idx ? { ...p, ignored: checked } : p))
                                                            );
                                                        }}
                                                    />
                                                </Group>

                                                {item.alerts.length > 0 && !item.ignored && (
                                                    <Stack gap={2}>
                                                        {item.alerts.map((al, aIdx) => (
                                                            <Text key={aIdx} size="xs" c="orange.8" fw={500}>
                                                                • {al.message}
                                                            </Text>
                                                        ))}
                                                    </Stack>
                                                )}

                                                {!item.ignored && (
                                                    <Group gap="xs" align="flex-end" wrap="wrap">
                                                        <TextInput
                                                            size="xs"
                                                            label="Nome"
                                                            value={item.name || ''}
                                                            error={!item.name?.trim() ? 'Obrigatório' : undefined}
                                                            onChange={(e) => {
                                                                const val = e.currentTarget.value;
                                                                setProducts((prev) =>
                                                                    prev.map((p, i) => (i === idx ? { ...p, name: val } : p))
                                                                );
                                                            }}
                                                            style={{ flex: 1, minWidth: 180 }}
                                                        />
                                                        <NumberInput
                                                            size="xs"
                                                            label="Qtd. Emb."
                                                            w={110}
                                                            min={0.01}
                                                            max={1000000}
                                                            decimalSeparator=","
                                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                            onPaste={handleDecimalPaste}
                                                            value={item.packageQuantity ?? ''}
                                                            error={
                                                                item.packageQuantity == null || item.packageQuantity <= 0
                                                                    ? 'Inválido'
                                                                    : undefined
                                                            }
                                                            onChange={(val) => {
                                                                const num = val === '' ? null : toNumeric(val);
                                                                setProducts((prev) =>
                                                                    prev.map((p, i) => (i === idx ? { ...p, packageQuantity: num } : p))
                                                                );
                                                            }}
                                                        />
                                                        <Select
                                                            size="xs"
                                                            label="Un."
                                                            w={80}
                                                            data={UNIT_OPTIONS}
                                                            value={item.unit || 'g'}
                                                            onChange={(val) => {
                                                                setProducts((prev) =>
                                                                    prev.map((p, i) => (i === idx ? { ...p, unit: val || 'g' } : p))
                                                                );
                                                            }}
                                                        />
                                                        <NumberInput
                                                            size="xs"
                                                            label="Preço (R$)"
                                                            w={110}
                                                            min={0}
                                                            max={10000000}
                                                            decimalScale={2}
                                                            decimalSeparator=","
                                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                            onPaste={handleDecimalPaste}
                                                            value={item.price ?? ''}
                                                            error={item.price == null || item.price < 0 ? 'Inválido' : undefined}
                                                            onChange={(val) => {
                                                                const num = val === '' ? null : toNumeric(val);
                                                                setProducts((prev) =>
                                                                    prev.map((p, i) => (i === idx ? { ...p, price: num } : p))
                                                                );
                                                            }}
                                                        />
                                                        {item.duplicateGroupKey && (
                                                            <Select
                                                                size="xs"
                                                                label="Duplicidade"
                                                                placeholder="Escolher..."
                                                                w={165}
                                                                data={DUPLICATE_OPTIONS}
                                                                value={item.duplicateAction || null}
                                                                error={!item.duplicateAction ? 'Selecione' : undefined}
                                                                onChange={(val) => {
                                                                    setProducts((prev) =>
                                                                        prev.map((p, i) =>
                                                                            i === idx
                                                                                ? { ...p, duplicateAction: (val as DuplicateResolution) || undefined }
                                                                                : p
                                                                        )
                                                                    );
                                                                }}
                                                            />
                                                        )}
                                                    </Group>
                                                )}
                                            </Stack>
                                        </Paper>
                                    );
                                })
                            )}
                        </Stack>
                    </Tabs.Panel>

                    <Tabs.Panel value="recipes">
                        <Stack gap="xs">
                            {visibleRecipes.length === 0 ? (
                                <Text size="sm" c="dimmed" ta="center" py="md">
                                    Nenhuma receita para exibir neste filtro.
                                </Text>
                            ) : (
                                visibleRecipes.map((item) => {
                                    const pending = isRecipePending(item);
                                    const idx = recipes.findIndex((r) => r.rowNumber === item.rowNumber);
                                    return (
                                        <Paper
                                            key={`csv-rec-${item.rowNumber}`}
                                            withBorder
                                            radius="md"
                                            p="sm"
                                            bg={item.ignored ? '#f8fafc' : pending ? '#fff7ed' : '#ffffff'}
                                            style={{ opacity: item.ignored ? 0.65 : 1 }}
                                        >
                                            <Stack gap="xs">
                                                <Group justify="space-between" wrap="wrap" gap="xs">
                                                    <Group gap={6}>
                                                        <Badge size="xs" variant="light" color="gray">
                                                            Linha {item.rowNumber}
                                                        </Badge>
                                                        <Badge
                                                            size="xs"
                                                            color={item.ignored ? 'gray' : pending ? 'orange' : 'emerald'}
                                                        >
                                                            {item.ignored ? 'Ignorado' : pending ? 'PENDENTE_REVISAO' : 'Pronto'}
                                                        </Badge>
                                                        {item.hasOriginalNaN && (
                                                            <Badge size="xs" color="red" variant="light">
                                                                Continha NaN (recalcular)
                                                            </Badge>
                                                        )}
                                                    </Group>
                                                    <Checkbox
                                                        size="xs"
                                                        label="Ignorar linha"
                                                        checked={item.ignored}
                                                        onChange={(e) => {
                                                            const checked = e.currentTarget.checked;
                                                            setRecipes((prev) =>
                                                                prev.map((r, i) => (i === idx ? { ...r, ignored: checked } : r))
                                                            );
                                                        }}
                                                    />
                                                </Group>

                                                {item.alerts.length > 0 && !item.ignored && (
                                                    <Stack gap={2}>
                                                        {item.alerts.map((al, aIdx) => (
                                                            <Text key={aIdx} size="xs" c="orange.8" fw={500}>
                                                                • {al.message}
                                                            </Text>
                                                        ))}
                                                    </Stack>
                                                )}

                                                {!item.ignored && (
                                                    <Group gap="xs" align="flex-end" wrap="wrap">
                                                        <TextInput
                                                            size="xs"
                                                            label="Nome da Receita"
                                                            value={item.name || ''}
                                                            error={!item.name?.trim() ? 'Obrigatório' : undefined}
                                                            onChange={(e) => {
                                                                const val = e.currentTarget.value;
                                                                setRecipes((prev) =>
                                                                    prev.map((r, i) => (i === idx ? { ...r, name: val } : r))
                                                                );
                                                            }}
                                                            style={{ flex: 1, minWidth: 180 }}
                                                        />
                                                        <NumberInput
                                                            size="xs"
                                                            label="Rendimento"
                                                            w={105}
                                                            min={1}
                                                            max={1000000}
                                                            value={item.yield ?? 1}
                                                            onChange={(val) => {
                                                                const num = val === '' ? 1 : toNumeric(val);
                                                                setRecipes((prev) =>
                                                                    prev.map((r, i) => (i === idx ? { ...r, yield: num } : r))
                                                                );
                                                            }}
                                                        />
                                                        {item.hasOriginalNaN && (
                                                            <Checkbox
                                                                size="xs"
                                                                label="Confirmar recálculo automático"
                                                                checked={Boolean(item.nanConfirmed)}
                                                                onChange={(e) => {
                                                                    const checked = e.currentTarget.checked;
                                                                    setRecipes((prev) =>
                                                                        prev.map((r, i) => (i === idx ? { ...r, nanConfirmed: checked } : r))
                                                                    );
                                                                }}
                                                            />
                                                        )}
                                                        {item.duplicateGroupKey && (
                                                            <Select
                                                                size="xs"
                                                                label="Duplicidade"
                                                                placeholder="Escolher..."
                                                                w={165}
                                                                data={DUPLICATE_OPTIONS}
                                                                value={item.duplicateAction || null}
                                                                error={!item.duplicateAction ? 'Selecione' : undefined}
                                                                onChange={(val) => {
                                                                    setRecipes((prev) =>
                                                                        prev.map((r, i) =>
                                                                            i === idx
                                                                                ? { ...r, duplicateAction: (val as DuplicateResolution) || undefined }
                                                                                : r
                                                                        )
                                                                    );
                                                                }}
                                                            />
                                                        )}
                                                    </Group>
                                                )}
                                            </Stack>
                                        </Paper>
                                    );
                                })
                            )}
                        </Stack>
                    </Tabs.Panel>

                    <Tabs.Panel value="cashflow">
                        <Stack gap="xs">
                            {visibleCashFlow.length === 0 ? (
                                <Text size="sm" c="dimmed" ta="center" py="md">
                                    Nenhum lançamento de fluxo de caixa para exibir neste filtro.
                                </Text>
                            ) : (
                                visibleCashFlow.map((item) => {
                                    const pending = isCashFlowPending(item);
                                    const idx = cashFlow.findIndex((c) => c.rowNumber === item.rowNumber);
                                    return (
                                        <Paper
                                            key={`csv-cf-${item.rowNumber}`}
                                            withBorder
                                            radius="md"
                                            p="sm"
                                            bg={item.ignored ? '#f8fafc' : pending ? '#fff7ed' : '#ffffff'}
                                            style={{ opacity: item.ignored ? 0.65 : 1 }}
                                        >
                                            <Stack gap="xs">
                                                <Group justify="space-between" wrap="wrap" gap="xs">
                                                    <Group gap={6}>
                                                        <Badge size="xs" variant="light" color="gray">
                                                            Linha {item.rowNumber}
                                                        </Badge>
                                                        <Badge
                                                            size="xs"
                                                            color={item.ignored ? 'gray' : pending ? 'orange' : 'emerald'}
                                                        >
                                                            {item.ignored ? 'Ignorado' : pending ? 'PENDENTE_REVISAO' : 'Pronto'}
                                                        </Badge>
                                                        {item.originalDateText && item.originalDateText !== item.date && (
                                                            <Badge size="xs" variant="outline" color="orange">
                                                                Original: {item.originalDateText}
                                                            </Badge>
                                                        )}
                                                    </Group>
                                                    <Checkbox
                                                        size="xs"
                                                        label="Ignorar linha"
                                                        checked={item.ignored}
                                                        onChange={(e) => {
                                                            const checked = e.currentTarget.checked;
                                                            setCashFlow((prev) =>
                                                                prev.map((c, i) => (i === idx ? { ...c, ignored: checked } : c))
                                                            );
                                                        }}
                                                    />
                                                </Group>

                                                {item.alerts.length > 0 && !item.ignored && (
                                                    <Stack gap={2}>
                                                        {item.alerts.map((al, aIdx) => (
                                                            <Text key={aIdx} size="xs" c="orange.8" fw={500}>
                                                                • {al.message}
                                                            </Text>
                                                        ))}
                                                    </Stack>
                                                )}

                                                {!item.ignored && (
                                                    <Group gap="xs" align="flex-end" wrap="wrap">
                                                        <TextInput
                                                            type="date"
                                                            size="xs"
                                                            label="Data"
                                                            w={150}
                                                            value={item.date || ''}
                                                            error={!item.date ? 'Informe a data' : undefined}
                                                            onChange={(e) => {
                                                                const val = e.currentTarget.value;
                                                                setCashFlow((prev) =>
                                                                    prev.map((c, i) => (i === idx ? { ...c, date: val } : c))
                                                                );
                                                            }}
                                                        />
                                                        <TextInput
                                                            size="xs"
                                                            label="Descrição"
                                                            value={item.description || ''}
                                                            error={!item.description?.trim() ? 'Obrigatório' : undefined}
                                                            onChange={(e) => {
                                                                const val = e.currentTarget.value;
                                                                setCashFlow((prev) =>
                                                                    prev.map((c, i) => (i === idx ? { ...c, description: val } : c))
                                                                );
                                                            }}
                                                            style={{ flex: 1, minWidth: 180 }}
                                                        />
                                                        <NumberInput
                                                            size="xs"
                                                            label="Entrada (R$)"
                                                            w={110}
                                                            min={0}
                                                            decimalScale={2}
                                                            decimalSeparator=","
                                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                            onPaste={handleDecimalPaste}
                                                            value={item.income ?? 0}
                                                            onChange={(val) => {
                                                                const num = val === '' ? 0 : toNumeric(val);
                                                                setCashFlow((prev) =>
                                                                    prev.map((c, i) => (i === idx ? { ...c, income: num } : c))
                                                                );
                                                            }}
                                                        />
                                                        <NumberInput
                                                            size="xs"
                                                            label="Saída (R$)"
                                                            w={110}
                                                            min={0}
                                                            decimalScale={2}
                                                            decimalSeparator=","
                                                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                                            onPaste={handleDecimalPaste}
                                                            value={item.expense ?? 0}
                                                            onChange={(val) => {
                                                                const num = val === '' ? 0 : toNumeric(val);
                                                                setCashFlow((prev) =>
                                                                    prev.map((c, i) => (i === idx ? { ...c, expense: num } : c))
                                                                );
                                                            }}
                                                        />
                                                    </Group>
                                                )}
                                            </Stack>
                                        </Paper>
                                    );
                                })
                            )}
                        </Stack>
                    </Tabs.Panel>
                </Tabs>

                <Group justify="space-between" pt="sm" style={{ borderTop: '1px solid #e2e8f0' }}>
                    <Button
                        variant="subtle"
                        color="gray"
                        size="xs"
                        leftSection={<Trash2 size={14} />}
                        onClick={onReset}
                    >
                        Descartar CSV
                    </Button>
                    <Button
                        color="emerald"
                        leftSection={<Check size={16} />}
                        loading={confirming}
                        disabled={summary.pendingCount > 0 || summary.readyCount === 0}
                        onClick={handleConfirm}
                    >
                        Confirmar Importação ({summary.readyCount})
                    </Button>
                </Group>
            </Stack>
        </Card>
    );
}
