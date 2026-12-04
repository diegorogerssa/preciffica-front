import { useState, useEffect } from 'react';
import {
    Card, NumberInput, Button, Group, Stack, Text, Title, Box, SimpleGrid
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Save, TrendingUp } from 'lucide-react';
import { api } from '../services/api';

function Settings() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [settings, setSettings] = useState({
        companyProfitPercentage: 20,
        salaryProfitPercentage: 15,
    });

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const response = await api.getSettings();
            if (response.isSuccess && response.data) {
                setSettings({
                    companyProfitPercentage: response.data.companyProfitPercentage,
                    salaryProfitPercentage: response.data.salaryProfitPercentage,
                });
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const response = await api.updateSettings(settings);
            if (response.isSuccess) {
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
        return <Text ta="center" py="xl" c="dimmed">Carregando...</Text>;
    }

    const totalProfit = settings.companyProfitPercentage + settings.salaryProfitPercentage;

    return (
        <Stack gap="lg" maw={820}>
            <Box>
                <Title order={2}>Configurações Financeiras</Title>
                <Text size="sm" c="dimmed">Defina as margens de lucro globais para a empresa.</Text>
            </Box>

            <Card withBorder radius="md" p="lg">
                <Stack gap="lg">
                    <Box className="info-box-blue">
                        <Group gap={8} align="flex-start" wrap="nowrap">
                            <TrendingUp size={18} style={{ marginTop: 2, flexShrink: 0 }} />
                            <Box>
                                <Text fw={600} size="sm">Nota sobre Custos e Taxas</Text>
                                <Text size="xs">
                                    Os custos fixos, variáveis, taxas de cartão e plataforma agora são definidos individualmente na criação de cada Receita. Aqui você define apenas a estratégia global de divisão de lucros.
                                </Text>
                            </Box>
                        </Group>
                    </Box>

                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
                        <Stack gap="md">
                            <Text fw={700} size="sm">Margens de Lucro</Text>
                            <NumberInput
                                label="Lucro da Empresa (%)"
                                description="Reinvestimento e Fundo de Reserva."
                                min={0}
                                max={100}
                                value={settings.companyProfitPercentage}
                                onChange={(val) =>
                                    setSettings({ ...settings, companyProfitPercentage: Number(val) || 0 })
                                }
                            />
                            <NumberInput
                                label="Lucro Salário (Pró-labore) (%)"
                                description="Mão de obra do dono."
                                min={0}
                                max={100}
                                value={settings.salaryProfitPercentage}
                                onChange={(val) =>
                                    setSettings({ ...settings, salaryProfitPercentage: Number(val) || 0 })
                                }
                            />
                            <Box className="info-box-green">
                                Total Lucro: {totalProfit}%
                            </Box>
                        </Stack>

                        <Card withBorder radius="md" p="md" bg="#f8fafc">
                            <Text fw={700} size="sm" mb="xs">Como funciona:</Text>
                            <Stack gap={6} c="dimmed" fz="xs">
                                <Text size="xs">• O preço sugerido da receita cobre primeiro os custos de insumos.</Text>
                                <Text size="xs">• Em seguida, aplica-se os custos fixos/variáveis (definidos na receita).</Text>
                                <Text size="xs">• Sobre esse montante, aplica-se a margem de lucro total definida aqui.</Text>
                            </Stack>
                        </Card>
                    </SimpleGrid>

                    <Group justify="flex-end">
                        <Button leftSection={<Save size={16} />} onClick={handleSave} loading={saving}>
                            Salvar Configurações
                        </Button>
                    </Group>
                </Stack>
            </Card>
        </Stack>
    );
}

export default Settings;
