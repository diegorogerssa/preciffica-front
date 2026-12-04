import { useState, useEffect } from 'react';
import {
    Card, NumberInput, Button, Group, Stack, Text, Title, Box, SimpleGrid,
    Alert, Badge, Loader, Divider
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Save, TrendingUp, AlertTriangle, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { toNumeric, DECIMAL_SEPARATORS } from '../utils/format';

function Settings() {
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [initialSettings, setInitialSettings] = useState({
        defaultProfitPercentage: 100,
        companyProfitPercentage: 10,
        salaryProfitPercentage: 90,
        autoRecalculateRecipeCost: false,
    });
    const [defaultProfit, setDefaultProfit] = useState<number | string>(100);
    const [companyProfit, setCompanyProfit] = useState<number | string>(10);
    const [salaryProfit, setSalaryProfit] = useState<number | string>(90);
    const [autoRecalc, setAutoRecalc] = useState(false);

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
                    companyProfitPercentage: response.data.companyProfitPercentage,
                    salaryProfitPercentage: response.data.salaryProfitPercentage,
                    autoRecalculateRecipeCost: response.data.autoRecalculateRecipeCost ?? false,
                };
                setInitialSettings(loaded);
                setDefaultProfit(loaded.defaultProfitPercentage);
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
    const companyNum = toNumeric(companyProfit);
    const salaryNum = toNumeric(salaryProfit);
    const totalSplit = Number((companyNum + salaryNum).toFixed(2));
    const isSplitValid = Math.abs(totalSplit - 100) < 0.01;
    const isDirty =
        defaultProfitNum !== initialSettings.defaultProfitPercentage ||
        companyNum !== initialSettings.companyProfitPercentage ||
        salaryNum !== initialSettings.salaryProfitPercentage;

    const handleSave = async () => {
        if (!isSplitValid) {
            notifications.show({
                title: 'Divisão de lucro inválida',
                message: 'A soma de Lucro Empresa (%) e Lucro Salário (%) deve ser exatamente 100%.',
                color: 'red',
            });
            return;
        }
        setSaving(true);
        const payload = {
            defaultProfitPercentage: defaultProfitNum,
            companyProfitPercentage: companyNum,
            salaryProfitPercentage: salaryNum,
            autoRecalculateRecipeCost: autoRecalc,
        };
        try {
            const response = await api.updateSettings(payload);
            if (response.isSuccess) {
                setInitialSettings(payload);
                notifications.show({ title: 'Sucesso', message: 'Configurações salvas com sucesso!', color: 'emerald' });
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
        <Stack gap="lg" maw={820} className={isDirty ? 'has-sticky-form-bar' : undefined}>
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Box>
                    <Title order={2}>Configurações Financeiras</Title>
                    <Text size="sm" c="dimmed">Defina o lucro geral padrão e a divisão entre Empresa e Salário.</Text>
                </Box>
                {isDirty && (
                    <Badge color="yellow" variant="light">
                        Alterações não salvas
                    </Badge>
                )}
            </Group>

            <Card withBorder radius="md" p="lg">
                <Stack gap="lg">
                    <Box className="info-box-blue">
                        <Group gap={8} align="flex-start" wrap="nowrap">
                            <TrendingUp size={18} style={{ marginTop: 2, flexShrink: 0 }} />
                            <Box>
                                <Text fw={600} size="sm">Regra de Precificação</Text>
                                <Text size="xs">
                                    O <strong>Lucro Geral (%)</strong> funciona como markup sobre o custo com impostos (ex.: 100% dobra o custo) e pode ser ajustado em cada receita. Já <strong>Lucro Empresa + Lucro Salário</strong> definem como o lucro líquido será dividido e devem somar <strong>100%</strong>.
                                </Text>
                            </Box>
                        </Group>
                    </Box>

                    {!isSplitValid && (
                        <Alert color="red" icon={<AlertTriangle size={16} />} title="Divisão de lucro inválida">
                            A soma de Lucro Empresa ({companyNum}%) + Lucro Salário ({salaryNum}%) está em <strong>{totalSplit}%</strong>. Ela deve somar exatamente <strong>100%</strong> (ex.: 10% Empresa e 90% Salário).
                        </Alert>
                    )}

                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
                        <Stack gap="md">
                            <Text fw={700} size="sm">Lucro Geral Padrão (Markup)</Text>
                            <NumberInput
                                label="Lucro Geral Padrão (%)"
                                description="Sugerido ao criar novas receitas (ex.: 100% dobra o custo com impostos)."
                                placeholder="100"
                                min={0}
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                inputMode="decimal"
                                value={defaultProfit}
                                onChange={setDefaultProfit}
                            />

                            <Divider />

                            <Text fw={700} size="sm">Divisão do Lucro Líquido (deve somar 100%)</Text>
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
                            <Text fw={700} size="sm" mb="xs">Como funciona:</Text>
                            <Stack gap={6} c="dimmed" fz="xs">
                                <Text size="xs">• <strong>Custo com Impostos</strong> = Custo Insumos × (1 + Custos Fixos% + Custos Variáveis%).</Text>
                                <Text size="xs">• <strong>Valor Base</strong> = Custo com Impostos × (1 + Lucro Geral%) ÷ Rendimento.</Text>
                                <Text size="xs">• <strong>Venda Direta</strong> = Valor Base ÷ (1 − Taxa Cartão%).</Text>
                                <Text size="xs">• <strong>Plataforma / iFood</strong> = Valor Base ÷ (1 − Taxa Plataforma%).</Text>
                                <Text size="xs">• <strong>Divisão do Lucro</strong>: o lucro líquido obtido é repartido entre Empresa ({companyNum}%) e Salário ({salaryNum}%).</Text>
                            </Stack>
                        </Card>
                    </SimpleGrid>

                    <Group justify="flex-end" visibleFrom="md">
                        <Button
                            leftSection={<Save size={16} />}
                            onClick={handleSave}
                            loading={saving}
                            disabled={!isSplitValid}
                        >
                            Salvar Configurações
                        </Button>
                    </Group>
                </Stack>
            </Card>

            {/* Mobile sticky save bar */}
            <Box className="form-sticky-bar" hiddenFrom="md">
                <Button
                    fullWidth
                    leftSection={<Save size={16} />}
                    onClick={handleSave}
                    loading={saving}
                    disabled={!isSplitValid}
                >
                    Salvar Configurações
                </Button>
            </Box>
        </Stack>
    );
}

export default Settings;
