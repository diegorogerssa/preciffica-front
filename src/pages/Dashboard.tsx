import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Card, SimpleGrid, Group, Stack, Text, Title, Box, Button,
    SegmentedControl, Loader, Alert, Grid, Table, Badge
} from '@mantine/core';
import {
    DollarSign, TrendingUp, ShoppingCart, Percent, Plus, ChefHat,
    AlertTriangle, RefreshCw, Award
} from 'lucide-react';
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts';
import {
    api,
    type DashboardMetrics,
    type FinancialPerformance,
    type TopSellingProduct,
} from '../services/api';
import { formatCurrency } from '../utils/format';

function Dashboard() {
    const navigate = useNavigate();
    const [period, setPeriod] = useState<string>('30');
    const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
    const [financial, setFinancial] = useState<FinancialPerformance[]>([]);
    const [topProducts, setTopProducts] = useState<TopSellingProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    useEffect(() => {
        loadDashboard(period);
    }, [period]);

    const loadDashboard = async (selectedPeriod: string) => {
        setLoading(true);
        setLoadError(null);
        const daysNum = selectedPeriod === 'all' ? undefined : Number(selectedPeriod);
        try {
            const [summaryRes, financialRes, topRes] = await Promise.all([
                api.getDashboardSummary(daysNum),
                api.getFinancialPerformance(daysNum ?? 90),
                api.getTopSellingProducts(daysNum),
            ]);

            if (summaryRes.isSuccess && summaryRes.data) setMetrics(summaryRes.data);
            if (financialRes.isSuccess && financialRes.data) setFinancial(financialRes.data);
            if (topRes.isSuccess && topRes.data) setTopProducts(topRes.data);
        } catch (error) {
            console.error('Error loading dashboard:', error);
            setLoadError('Não foi possível carregar os indicadores do Dashboard.');
        } finally {
            setLoading(false);
        }
    };

    if (loading && !metrics) {
        return (
            <Stack align="center" justify="center" py="xl" gap="xs">
                <Loader color="emerald" size="md" />
                <Text size="sm" c="dimmed">Carregando indicadores...</Text>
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
                        onClick={() => loadDashboard(period)}
                    >
                        Tentar novamente
                    </Button>
                </Stack>
            </Alert>
        );
    }

    const kpis = [
        {
            label: 'Faturamento Total',
            value: formatCurrency(metrics?.totalRevenue || 0),
            icon: DollarSign,
            color: '#059669',
            bg: '#ecfdf5',
        },
        {
            label: 'Lucro Líquido',
            value: formatCurrency(metrics?.netProfit || 0),
            icon: TrendingUp,
            color: '#2563eb',
            bg: '#eff6ff',
        },
        {
            label: 'Margem Média',
            value: `${(metrics?.marginPercentage || 0).toFixed(1).replace('.', ',')}%`,
            icon: Percent,
            color: '#7c3aed',
            bg: '#f5f3ff',
        },
        {
            label: 'Total de Pedidos',
            value: String(metrics?.ordersCount || 0),
            icon: ShoppingCart,
            color: '#d97706',
            bg: '#fffbeb',
        },
    ];

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center" wrap="wrap" gap="md">
                <Box>
                    <Title order={2}>Dashboard</Title>
                    <Text size="sm" c="dimmed">Visão geral de vendas, receitas e lucratividade.</Text>
                </Box>
                <Group gap="sm" wrap="wrap" w={{ base: '100%', sm: 'auto' }}>
                    <SegmentedControl
                        size="xs"
                        w={{ base: '100%', sm: 'auto' }}
                        value={period}
                        onChange={setPeriod}
                        data={[
                            { label: '7 dias', value: '7' },
                            { label: '30 dias', value: '30' },
                            { label: '90 dias', value: '90' },
                            { label: 'Tudo', value: 'all' },
                        ]}
                    />
                    <Group gap="xs" w={{ base: '100%', sm: 'auto' }} wrap="nowrap">
                        <Button
                            variant="light"
                            size="xs"
                            leftSection={<ChefHat size={15} />}
                            onClick={() => navigate('/recipes')}
                            style={{ whiteSpace: 'nowrap' }}
                        >
                            Receitas
                        </Button>
                        <Button
                            size="xs"
                            leftSection={<Plus size={15} />}
                            onClick={() => navigate('/orders')}
                            style={{ whiteSpace: 'nowrap' }}
                        >
                            Novo Pedido
                        </Button>
                    </Group>
                </Group>
            </Group>

            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
                {kpis.map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                        <Card key={kpi.label} withBorder radius="md" p="lg">
                            <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                                <Box style={{ minWidth: 0 }}>
                                    <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                                        {kpi.label}
                                    </Text>
                                    <Text fw={700} size="xl" mt={6}>
                                        {kpi.value}
                                    </Text>
                                </Box>
                                <Box
                                    style={{
                                        width: 40,
                                        height: 40,
                                        flexShrink: 0,
                                        borderRadius: 10,
                                        backgroundColor: kpi.bg,
                                        color: kpi.color,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <Icon size={20} />
                                </Box>
                            </Group>
                        </Card>
                    );
                })}
            </SimpleGrid>

            <Grid>
                <Grid.Col span={{ base: 12, lg: 7 }}>
                    <Card withBorder radius="md" p="lg" h="100%">
                        <Group justify="space-between" mb="md">
                            <Text fw={700} size="sm">Desempenho Financeiro</Text>
                            <Badge variant="light" color="gray" size="xs">
                                {period === 'all' ? 'Últimos 90 dias' : `Últimos ${period} dias`}
                            </Badge>
                        </Group>
                        {financial.length === 0 ? (
                            <Stack align="center" justify="center" h={260} gap="xs">
                                <Text size="sm" c="dimmed">Nenhuma venda registrada neste período.</Text>
                                <Button size="xs" variant="light" onClick={() => navigate('/orders')}>
                                    Registrar pedido
                                </Button>
                            </Stack>
                        ) : (
                            <Box style={{ height: 280 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={financial}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                                        <YAxis tick={{ fontSize: 12 }} width={60} />
                                        <Tooltip
                                            formatter={(value, name) => [
                                                formatCurrency(Number(value)),
                                                name === 'revenue' ? 'Faturamento' : 'Lucro Líquido',
                                            ]}
                                        />
                                        <Legend
                                            formatter={(val) => (val === 'revenue' ? 'Faturamento' : 'Lucro Líquido')}
                                        />
                                        <Bar dataKey="revenue" fill="#059669" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="profit" fill="#2563eb" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </Box>
                        )}
                    </Card>
                </Grid.Col>

                <Grid.Col span={{ base: 12, lg: 5 }}>
                    <Card withBorder radius="md" p="lg" h="100%">
                        <Group gap={8} mb="md">
                            <Award size={18} color="#059669" />
                            <Text fw={700} size="sm">Receitas Mais Vendidas</Text>
                        </Group>
                        {topProducts.length === 0 ? (
                            <Stack align="center" justify="center" h={240}>
                                <Text size="sm" c="dimmed">Sem vendas registradas no período.</Text>
                            </Stack>
                        ) : (
                            <Table.ScrollContainer minWidth={300}>
                                <Table verticalSpacing="sm">
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th>Receita</Table.Th>
                                            <Table.Th>Qtd</Table.Th>
                                            <Table.Th style={{ textAlign: 'right' }}>Receita</Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>
                                        {topProducts.map((item, idx) => (
                                            <Table.Tr key={`${item.name}-${idx}`}>
                                                <Table.Td>
                                                    <Text fw={600} size="sm">{item.name}</Text>
                                                </Table.Td>
                                                <Table.Td>
                                                    <Badge variant="light" color="emerald" size="sm">
                                                        {item.quantity}x
                                                    </Badge>
                                                </Table.Td>
                                                <Table.Td style={{ textAlign: 'right' }}>
                                                    <Text fw={600} size="sm">{formatCurrency(item.revenue)}</Text>
                                                </Table.Td>
                                            </Table.Tr>
                                        ))}
                                    </Table.Tbody>
                                </Table>
                            </Table.ScrollContainer>
                        )}
                    </Card>
                </Grid.Col>
            </Grid>
        </Stack>
    );
}

export default Dashboard;
