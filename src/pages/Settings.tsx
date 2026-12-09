import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    Card, NumberInput, Button, Group, Stack, Text, Title, Box, SimpleGrid,
    Alert, Badge, Loader, SegmentedControl, useMantineColorScheme
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    Save, TrendingUp, AlertTriangle, RefreshCw, Sliders, Store, ArrowRight, FileSpreadsheet, Download, HelpCircle, Sun, Moon
} from 'lucide-react';
import { api } from '../services/api';
import { startOnboardingTour } from '../utils/onboardingTour';
import { toNumeric, DECIMAL_SEPARATORS, handleDecimalPaste } from '../utils/format';
import { useRegisterUnsavedChanges } from '../contexts/unsavedChangesDef';

function Settings() {
    const { colorScheme, setColorScheme } = useMantineColorScheme();
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    // Financial settings
    const [initialSettings, setInitialSettings] = useState({
        defaultProfitPercentage: 100,
        defaultYield: 1,
        defaultCardFeePercentage: 2,
        defaultPlatformFeePercentage: 12,
        companyProfitPercentage: 10,
        salaryProfitPercentage: 90,
        autoRecalculateRecipeCost: false,
    });
    const [defaultProfit, setDefaultProfit] = useState<number | string>(100);
    const [defaultYield, setDefaultYield] = useState<number | string>(1);
    const [defaultCardFee, setDefaultCardFee] = useState<number | string>(2);
    const [defaultPlatformFee, setDefaultPlatformFee] = useState<number | string>(12);
    const [companyProfit, setCompanyProfit] = useState<number | string>(10);
    const [salaryProfit, setSalaryProfit] = useState<number | string>(90);
    const [autoRecalc, setAutoRecalc] = useState(false);
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const response = await api.getSettings();
            if (response.isSuccess && response.data) {
                const loaded = {
                    defaultProfitPercentage: response.data.defaultProfitPercentage ?? 100,
                    defaultYield: response.data.defaultYield && response.data.defaultYield > 0 ? response.data.defaultYield : 1,
                    defaultCardFeePercentage: response.data.defaultCardFeePercentage ?? 2,
                    defaultPlatformFeePercentage: response.data.defaultPlatformFeePercentage ?? 12,
                    companyProfitPercentage: response.data.companyProfitPercentage,
                    salaryProfitPercentage: response.data.salaryProfitPercentage,
                    autoRecalculateRecipeCost: response.data.autoRecalculateRecipeCost ?? false,
                };
                setInitialSettings(loaded);
                setDefaultProfit(loaded.defaultProfitPercentage);
                setDefaultYield(loaded.defaultYield);
                setDefaultCardFee(loaded.defaultCardFeePercentage);
                setDefaultPlatformFee(loaded.defaultPlatformFeePercentage);
                setCompanyProfit(loaded.companyProfitPercentage);
                setSalaryProfit(loaded.salaryProfitPercentage);
                setAutoRecalc(loaded.autoRecalculateRecipeCost);
            }
        } catch (error) {
            console.error('Error loading settings:', error);
            setLoadError('Não foi possível carregar as configurações.');
        } finally {
            setLoading(false);
        }
    };

    const defaultProfitNum = toNumeric(defaultProfit);
    const defaultYieldNum = Math.max(1, toNumeric(defaultYield) || 1);
    const defaultCardFeeNum = toNumeric(defaultCardFee);
    const defaultPlatformFeeNum = toNumeric(defaultPlatformFee);
    const companyNum = toNumeric(companyProfit);
    const salaryNum = toNumeric(salaryProfit);
    const totalSplit = Number((companyNum + salaryNum).toFixed(2));
    const isSplitValid = Math.abs(totalSplit - 100) < 0.01;
    const areFeesValid = defaultCardFeeNum >= 0 && defaultCardFeeNum < 100 && defaultPlatformFeeNum >= 0 && defaultPlatformFeeNum < 100;

    const isDirty =
        defaultProfitNum !== initialSettings.defaultProfitPercentage ||
        defaultYieldNum !== initialSettings.defaultYield ||
        defaultCardFeeNum !== initialSettings.defaultCardFeePercentage ||
        defaultPlatformFeeNum !== initialSettings.defaultPlatformFeePercentage ||
        companyNum !== initialSettings.companyProfitPercentage ||
        salaryNum !== initialSettings.salaryProfitPercentage;

    useRegisterUnsavedChanges('settings', isDirty);

    const handleSave = async () => {
        if (!isSplitValid) {
            notifications.show({
                title: 'Divisão de lucro inválida',
                message: 'A soma de Lucro Empresa (%) e Lucro Salário (%) deve ser exatamente 100%.',
                color: 'red',
            });
            return;
        }
        if (!areFeesValid) {
            notifications.show({
                title: 'Taxas inválidas',
                message: 'As taxas padrão de cartão e plataforma devem estar entre 0% e 99,99%.',
                color: 'red',
            });
            return;
        }
        setSaving(true);
        const payload = {
            defaultProfitPercentage: defaultProfitNum,
            defaultYield: defaultYieldNum,
            defaultCardFeePercentage: defaultCardFeeNum,
            defaultPlatformFeePercentage: defaultPlatformFeeNum,
            companyProfitPercentage: companyNum,
            salaryProfitPercentage: salaryNum,
            autoRecalculateRecipeCost: autoRecalc,
        };
        try {
            const response = await api.updateSettings(payload);
            if (response.isSuccess) {
                setInitialSettings(payload);
                notifications.show({ title: 'Sucesso', message: 'Configurações financeiras salvas!', color: 'emerald' });
            } else {
                notifications.show({
                    title: 'Erro',
                    message: response.message || 'Erro ao salvar configurações.',
                    color: 'red',
                });
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao salvar configurações.', color: 'red' });
        } finally {
            setSaving(false);
        }
    };

    const handleDownloadTemplate = async () => {
        setDownloadingTemplate(true);
        try {
            await api.downloadSpreadsheetTemplate();
            notifications.show({
                title: 'Modelo baixado',
                message: 'Planilha modelo-preciffica.xlsx salva com sucesso.',
                color: 'emerald',
            });
        } catch (err) {
            notifications.show({
                title: 'Erro ao baixar',
                message: err instanceof Error ? err.message : 'Não foi possível baixar a planilha modelo.',
                color: 'red',
            });
        } finally {
            setDownloadingTemplate(false);
        }
    };

    if (loading) {
        return (
            <Stack align="center" justify="center" py="xl" gap="xs">
                <Loader color="emerald" size="md" />
                <Text size="sm" c="dimmed">Carregando configurações...</Text>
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
                        onClick={loadSettings}
                    >
                        Tentar novamente
                    </Button>
                </Stack>
            </Alert>
        );
    }

    return (
        <Stack gap="lg" maw={920} className={isDirty ? 'has-sticky-form-bar' : undefined}>
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Box>
                    <Group gap="xs" align="center">
                        <Title order={2}>Configurações</Title>
                        <Button
                            size="compact-xs"
                            variant="subtle"
                            color="gray"
                            leftSection={<HelpCircle size={13} />}
                            onClick={startOnboardingTour}
                        >
                            Rever guia de boas-vindas
                        </Button>
                    </Group>
                    <Text size="sm" c="dimmed">
                        Gerencie a divisão global do lucro e os valores padrão para novas receitas.
                    </Text>
                </Box>
                {isDirty && (
                    <Badge color="yellow" variant="light">
                        Alterações financeiras não salvas
                    </Badge>
                )}
            </Group>

            {/* BLOCO 1: Regra Global — Divisão do Lucro */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
                        <Group gap="xs" wrap="nowrap" align="flex-start">
                            <TrendingUp size={18} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
                            <Box style={{ minWidth: 0, flex: 1 }}>
                                <Text fw={700} size="md">1. Divisão Global do Lucro Líquido</Text>
                                <Text size="xs" c="dimmed">
                                    Regra global: define como o lucro líquido será repartido e se aplica imediatamente a <strong>todas as receitas e novos pedidos</strong>.
                                </Text>
                            </Box>
                        </Group>
                        <Badge color="emerald" variant="light" size="sm">
                            Global (soma 100%)
                        </Badge>
                    </Group>

                    {!isSplitValid && (
                        <Alert color="red" icon={<AlertTriangle size={16} />} title="Divisão de lucro inválida">
                            A soma de Lucro Empresa ({companyNum}%) + Lucro Salário ({salaryNum}%) está em <strong>{totalSplit}%</strong>. Ela deve somar exatamente <strong>100%</strong> (ex.: 10% Empresa e 90% Salário).
                        </Alert>
                    )}

                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
                        <Stack gap="md">
                            <NumberInput
                                label="Lucro da Empresa (%)"
                                description="Fatia destinada a reinvestimento e fundo de reserva."
                                placeholder="10"
                                min={0}
                                max={100}
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                inputMode="decimal"
                                value={companyProfit}
                                onChange={setCompanyProfit}
                            />
                            <NumberInput
                                label="Lucro Salário (Pró-labore) (%)"
                                description="Fatia destinada à sua remuneração."
                                placeholder="90"
                                min={0}
                                max={100}
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                inputMode="decimal"
                                value={salaryProfit}
                                onChange={setSalaryProfit}
                            />
                            <Box className="info-box-green">
                                Divisão Total: {totalSplit}% {isSplitValid ? '(Válido)' : '(precisa ser 100%)'}
                            </Box>
                        </Stack>

                        <Card withBorder radius="md" p="md" bg="#f8fafc">
                            <Text fw={700} size="sm" mb="xs">Como o cálculo funciona:</Text>
                            <Stack gap={6} c="dimmed" fz="xs">
                                <Text size="xs">• <strong>Custo com Impostos</strong> = Custo Insumos × (1 + Custos Fixos e Variáveis%).</Text>
                                <Text size="xs">• <strong>Valor Base</strong> = Custo com Impostos × (1 + Lucro Geral%) ÷ Rendimento.</Text>
                                <Text size="xs">• <strong>Venda Direta</strong> = Valor Base ÷ (1 − Taxa Cartão%).</Text>
                                <Text size="xs">• <strong>Plataforma / iFood</strong> = Valor Base ÷ (1 − Taxa Plataforma%).</Text>
                                <Text size="xs">• <strong>Divisão do Lucro</strong>: o lucro líquido obtido é repartido entre Empresa ({companyNum}%) e Salário ({salaryNum}%).</Text>
                            </Stack>
                        </Card>
                    </SimpleGrid>
                </Stack>
            </Card>

            {/* BLOCO 2: Valores Padrão para Novas Receitas */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
                        <Group gap="xs" wrap="nowrap" align="flex-start">
                            <Sliders size={18} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
                            <Box style={{ minWidth: 0, flex: 1 }}>
                                <Text fw={700} size="md">2. Valores Padrão para Novas Receitas</Text>
                                <Text size="xs" c="dimmed">
                                    Apenas <strong>pré-preenchimento inicial</strong> ao clicar em &quot;Nova Receita&quot; (você pode ajustar em cada receita e <strong>não altera receitas já salvas</strong>).
                                </Text>
                            </Box>
                        </Group>
                        <Badge color="blue" variant="light" size="sm">
                            Pré-preenchimento inicial
                        </Badge>
                    </Group>

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        <NumberInput
                            label="Lucro Geral Padrão (%)"
                            description="Markup sobre custo com impostos (ex.: 100% dobra o custo)."
                            placeholder="100"
                            min={0}
                            max={10000}
                            decimalSeparator=","
                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                            onPaste={handleDecimalPaste}
                            inputMode="decimal"
                            value={defaultProfit}
                            onChange={setDefaultProfit}
                        />
                        <NumberInput
                            label="Rendimento Padrão (unid./porções)"
                            description="Quantidade padrão produzida pela receita (ex.: 1 bolo)."
                            placeholder="1"
                            min={1}
                            max={1000000}
                            allowDecimal={false}
                            inputMode="numeric"
                            value={defaultYield}
                            onChange={setDefaultYield}
                        />
                        <NumberInput
                            label="Taxa Cartão Prevista Padrão (%)"
                            description="Taxa média da maquininha para venda direta."
                            placeholder="2"
                            min={0}
                            max={99.99}
                            decimalSeparator=","
                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                            onPaste={handleDecimalPaste}
                            inputMode="decimal"
                            value={defaultCardFee}
                            onChange={setDefaultCardFee}
                        />
                        <NumberInput
                            label="Taxa Plataforma / iFood Padrão (%)"
                            description="Comissão padrão cobrada por apps de delivery."
                            placeholder="12"
                            min={0}
                            max={99.99}
                            decimalSeparator=","
                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                            onPaste={handleDecimalPaste}
                            inputMode="decimal"
                            value={defaultPlatformFee}
                            onChange={setDefaultPlatformFee}
                        />
                    </SimpleGrid>

                    <Group justify="flex-end" visibleFrom="md" mt="xs">
                        <Button
                            leftSection={<Save size={16} />}
                            onClick={handleSave}
                            loading={saving}
                            disabled={!isSplitValid || !areFeesValid}
                        >
                            Salvar Configurações Financeiras
                        </Button>
                    </Group>
                </Stack>
            </Card>

            {/* Atalho informativo para a nova aba Vitrine */}
            <Card withBorder radius="md" p="md" bg="#f8fafc">
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                    <Group gap="xs" wrap="nowrap" align="flex-start">
                        <Store size={18} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                        <Box style={{ minWidth: 0, flex: 1 }}>
                            <Text fw={700} size="sm">Configurações da Vitrine / Cardápio Online</Text>
                            <Text size="xs" c="dimmed">
                                Agora a Vitrine tem uma aba própria no menu para personalizar cores, banner, categorias e campos do pedido.
                            </Text>
                        </Box>
                    </Group>
                    <Button
                        component={Link}
                        to="/vitrine"
                        size="xs"
                        variant="light"
                        color="emerald"
                        rightSection={<ArrowRight size={14} />}
                    >
                        Ir para Vitrine
                    </Button>
                </Group>
            </Card>

            {/* BLOCO 2.5: Aparência / Tema */}
            <Card withBorder radius="md" p="md">
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                    <Group gap="xs" wrap="nowrap">
                        {colorScheme === 'dark' ? (
                            <Moon size={18} color="#34d399" />
                        ) : (
                            <Sun size={18} color="#059669" />
                        )}
                        <Box>
                            <Text fw={700} size="sm">Aparência</Text>
                            <Text size="xs" c="dimmed">Escolha entre o tema claro ou escuro.</Text>
                        </Box>
                    </Group>
                    <SegmentedControl
                        size="sm"
                        value={colorScheme === 'dark' ? 'dark' : 'light'}
                        onChange={(val) => setColorScheme(val === 'dark' ? 'dark' : 'light')}
                        data={[
                            {
                                value: 'light',
                                label: (
                                    <Group gap={5} wrap="nowrap">
                                        <Sun size={14} />
                                        <span>Claro</span>
                                    </Group>
                                ),
                            },
                            {
                                value: 'dark',
                                label: (
                                    <Group gap={5} wrap="nowrap">
                                        <Moon size={14} />
                                        <span>Escuro</span>
                                    </Group>
                                ),
                            },
                        ]}
                    />
                </Group>
            </Card>

            {/* BLOCO 3: Migração de Planilha (.xlsx) */}
            <Card withBorder radius="md" p="md" bg="#f0fdf4">
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                    <Group gap="xs" wrap="nowrap" align="flex-start">
                        <FileSpreadsheet size={20} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
                        <Box style={{ minWidth: 0, flex: 1 }}>
                            <Text fw={700} size="sm">Migrar de Planilha (.xlsx)</Text>
                            <Text size="xs" c="dimmed">
                                Importe seus insumos, fichas técnicas e taxas de uma planilha Excel (inclusive a Planilha 2025) ou baixe nosso modelo pronto.
                            </Text>
                        </Box>
                    </Group>
                    <Group gap="xs" wrap="wrap">
                        <Button
                            size="xs"
                            variant="default"
                            leftSection={<Download size={14} />}
                            loading={downloadingTemplate}
                            onClick={handleDownloadTemplate}
                        >
                            Baixar Planilha Modelo
                        </Button>
                        <Button
                            component={Link}
                            to="/import"
                            size="xs"
                            color="emerald"
                            rightSection={<ArrowRight size={14} />}
                        >
                            Importar Planilha (.xlsx)
                        </Button>
                    </Group>
                </Group>
            </Card>

            {/* Mobile sticky save bar for financial settings */}
            {isDirty && (
                <Box className="form-sticky-bar" hiddenFrom="md">
                    <Button
                        fullWidth
                        leftSection={<Save size={16} />}
                        onClick={handleSave}
                        loading={saving}
                        disabled={!isSplitValid || !areFeesValid}
                    >
                        Salvar Configurações Financeiras
                    </Button>
                </Box>
            )}
        </Stack>
    );
}

export default Settings;
