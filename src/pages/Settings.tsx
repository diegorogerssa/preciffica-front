import { useState, useEffect } from 'react';
import {
    Card, NumberInput, Button, Group, Stack, Text, Title, Box, SimpleGrid,
    Alert, Badge, Loader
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
        companyProfitPercentage: 20,
        salaryProfitPercentage: 15,
        autoRecalculateRecipeCost: false,
    });
    const [companyProfit, setCompanyProfit] = useState<number | string>(20);
    const [salaryProfit, setSalaryProfit] = useState<number | string>(15);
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
                    companyProfitPercentage: response.data.companyProfitPercentage,
                    salaryProfitPercentage: response.data.salaryProfitPercentage,
                    autoRecalculateRecipeCost: response.data.autoRecalculateRecipeCost ?? false,
                };
                setInitialSettings(loaded);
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

    const companyNum = toNumeric(companyProfit);
    const salaryNum = toNumeric(salaryProfit);
    const totalProfit = companyNum + salaryNum;
    const isDirty =
        companyNum !== initialSettings.companyProfitPercentage ||
        salaryNum !== initialSettings.salaryProfitPercentage;

    const handleSave = async () => {
        if (totalProfit >= 100) {
            notifications.show({
                title: 'Margem inválida',
                message: 'A soma de Lucro Empresa + Lucro Salário deve ser menor que 100%.',
                color: 'red',
            });
            return;
        }
        setSaving(true);
        const payload = {
            companyProfitPercentage: companyNum,
            salaryProfitPercentage: salaryNum,
            autoRecalculateRecipeCost: autoRecalc,
        };
        try {
            const response = await api.updateSettings(payload);
            if (response.isSuccess) {
                setInitialSettings(payload);
                notifications.show({ title: 'Sucesso', message: 'Configurações salvas com sucesso!', color: 'emerald' });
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
                    <Text size="sm" c="dimmed">Defina as margens de lucro globais para precificação das receitas.</Text>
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
                                <Text fw={600} size="sm">Nota sobre Custos e Taxas</Text>
                                <Text size="xs">
                                    Os custos fixos, variáveis, taxas de cartão e plataforma são definidos individualmente em cada Receita. Aqui você define a estratégia global de divisão de lucros aplicada na margem sobre venda.
                                </Text>
                            </Box>
                        </Group>
                    </Box>

                    {totalProfit >= 100 && (
                        <Alert color="red" icon={<AlertTriangle size={16} />} title="Soma de margens inválida">
                            A soma de Lucro Empresa + Lucro Salário ({totalProfit}%) não pode atingir ou ultrapassar 100% na fórmula de margem sobre venda.
                        </Alert>
                    )}

                    {totalProfit === 0 && (
                        <Alert color="yellow" icon={<AlertTriangle size={16} />} title="Margem zerada">
                            Com lucro total em 0%, o preço sugerido das receitas cobrirá apenas os custos e taxas.
                        </Alert>
                    )}

                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
                        <Stack gap="md">
                            <Text fw={700} size="sm">Margens de Lucro</Text>
                            <NumberInput
                                label="Lucro da Empresa (%)"
                                description="Reinvestimento e Fundo de Reserva."
                                placeholder="0"
                                min={0}
                                max={99}
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                inputMode="decimal"
                                value={companyProfit}
                                onChange={setCompanyProfit}
                            />
                            <NumberInput
                                label="Lucro Salário (Pró-labore) (%)"
                                description="Mão de obra do dono."
                                placeholder="0"
                                min={0}
                                max={99}
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                inputMode="decimal"
                                value={salaryProfit}
                                onChange={setSalaryProfit}
                            />
                            <Box className="info-box-green">
                                Total Lucro: {totalProfit}%
                            </Box>
                        </Stack>

                        <Card withBorder radius="md" p="md" bg="#f8fafc">
                            <Text fw={700} size="sm" mb="xs">Como funciona:</Text>
                            <Stack gap={6} c="dimmed" fz="xs">
                                <Text size="xs">• O custo base soma os ingredientes da ficha técnica + custos fixos e variáveis.</Text>
                                <Text size="xs">• O preço sugerido usa margem sobre o preço de venda: Custo / (1 - Lucro% - Taxas%).</Text>
                                <Text size="xs">• A receita exibe dois preços sugeridos: Venda Direta (com cartão) e Plataforma/iFood.</Text>
                            </Stack>
                        </Card>
                    </SimpleGrid>

                    <Group justify="flex-end" visibleFrom="md">
                        <Button
                            leftSection={<Save size={16} />}
                            onClick={handleSave}
                            loading={saving}
                            disabled={totalProfit >= 100}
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
                    disabled={totalProfit >= 100}
                >
                    Salvar Configurações
                </Button>
            </Box>
        </Stack>
    );
}

export default Settings;
