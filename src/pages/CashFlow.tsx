import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Badge,
    Box,
    Button,
    Card,
    Group,
    Loader,
    Modal,
    NumberInput,
    SegmentedControl,
    Select,
    SimpleGrid,
    Stack,
    Table,
    Tabs,
    Text,
    TextInput,
    Title,
    ActionIcon,
    Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    AlertTriangle,
    ArrowDownCircle,
    ArrowUpCircle,
    Calendar,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    ShoppingCart,
    Trash2,
    Upload,
    Wallet,
} from 'lucide-react';
import { api, type CashFlowEntry, type CashFlowSummary } from '../services/api';
import { ConfirmModal } from '../components/ConfirmModal';
import { useRegisterUnsavedChanges } from '../contexts/unsavedChangesDef';
import { DECIMAL_SEPARATORS, formatCurrency, handleDecimalPaste, toNumeric } from '../utils/format';

const MONTH_OPTIONS = [
    { value: '', label: 'Todos os meses' },
    { value: '1', label: 'Janeiro' },
    { value: '2', label: 'Fevereiro' },
    { value: '3', label: 'Março' },
    { value: '4', label: 'Abril' },
    { value: '5', label: 'Maio' },
    { value: '6', label: 'Junho' },
    { value: '7', label: 'Julho' },
    { value: '8', label: 'Agosto' },
    { value: '9', label: 'Setembro' },
    { value: '10', label: 'Outubro' },
    { value: '11', label: 'Novembro' },
    { value: '12', label: 'Dezembro' },
];

function CashFlow() {
    const currentYear = new Date().getFullYear();
    const yearOptions = useMemo(() => {
        const years: { value: string; label: string }[] = [];
        for (let y = currentYear + 1; y >= currentYear - 5; y--) {
            years.push({ value: String(y), label: String(y) });
        }
        return years;
    }, [currentYear]);

    const [selectedYear, setSelectedYear] = useState<string>(String(currentYear));
    const [selectedMonth, setSelectedMonth] = useState<string>('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [search, setSearch] = useState('');

    const [entries, setEntries] = useState<CashFlowEntry[]>([]);
    const [summary, setSummary] = useState<CashFlowSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    // Create / Edit Modal
    const [modalOpened, setModalOpened] = useState(false);
    const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState<CashFlowEntry | null>(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<{
        date: string;
        type: 'Entrada' | 'Saida';
        description: string;
        amount: number | string;
        category: string;
    }>({
        date: new Date().toISOString().split('T')[0],
        type: 'Entrada',
        description: '',
        amount: '',
        category: '',
    });

    // Delete Modal
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const yearNum = Number(selectedYear) || currentYear;
            const monthNum = selectedMonth ? Number(selectedMonth) : undefined;
            const [entriesRes, summaryRes] = await Promise.all([
                api.getCashFlowEntries({
                    year: yearNum,
                    month: monthNum,
                    type: typeFilter || undefined,
                    search: search.trim() || undefined,
                }),
                api.getCashFlowSummary(yearNum),
            ]);
            setEntries(entriesRes.data || []);
            setSummary(summaryRes.data || null);
        } catch (err) {
            setLoadError(err instanceof Error ? err.message : 'Erro ao carregar fluxo de caixa.');
        } finally {
            setLoading(false);
        }
    }, [selectedYear, selectedMonth, typeFilter, search, currentYear]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const isFormDirty = useMemo(() => {
        if (!modalOpened) return false;
        if (!editingEntry) {
            return (
                form.description.trim() !== '' ||
                form.amount !== '' ||
                form.category.trim() !== '' ||
                form.type !== 'Entrada'
            );
        }
        const origDate = editingEntry.date.split('T')[0];
        return (
            form.date !== origDate ||
            form.type !== (editingEntry.type === 'Saida' ? 'Saida' : 'Entrada') ||
            form.description !== (editingEntry.description || '') ||
            String(form.amount) !== String(editingEntry.amount) ||
            form.category !== (editingEntry.category || '')
        );
    }, [modalOpened, editingEntry, form]);

    useRegisterUnsavedChanges('cash-flow-modal', isFormDirty);

    const handleRequestCloseModal = () => {
        if (isFormDirty) {
            setConfirmDiscardOpen(true);
            return;
        }
        setModalOpened(false);
    };

    const openCreateModal = () => {
        setEditingEntry(null);
        setForm({
            date: new Date().toISOString().split('T')[0],
            type: 'Entrada',
            description: '',
            amount: '',
            category: '',
        });
        setModalOpened(true);
    };

    const openEditModal = (entry: CashFlowEntry) => {
        setEditingEntry(entry);
        setForm({
            date: entry.date.split('T')[0],
            type: entry.type === 'Saida' ? 'Saida' : 'Entrada',
            description: entry.description || '',
            amount: entry.amount,
            category: entry.category || '',
        });
        setModalOpened(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        const amountNum = toNumeric(form.amount);
        if (!form.description.trim() || amountNum <= 0) {
            notifications.show({
                title: 'Dados inválidos',
                message: 'Informe uma descrição e um valor maior que zero.',
                color: 'yellow',
            });
            return;
        }
        setSaving(true);
        try {
            const payload = {
                date: form.date,
                type: form.type,
                description: form.description.trim(),
                amount: amountNum,
                category: form.category.trim() || null,
                orderId: editingEntry?.orderId ?? null,
            };
            if (editingEntry) {
                await api.updateCashFlowEntry(editingEntry.id, payload);
                notifications.show({
                    title: 'Lançamento atualizado',
                    message: 'Registro salvo com sucesso.',
                    color: 'emerald',
                });
            } else {
                await api.createCashFlowEntry(payload);
                notifications.show({
                    title: 'Lançamento registrado',
                    message: 'Entrada/saída adicionada ao fluxo de caixa.',
                    color: 'emerald',
                });
            }
            setModalOpened(false);
            await loadData();
        } catch (err) {
            notifications.show({
                title: 'Erro ao salvar',
                message: err instanceof Error ? err.message : 'Não foi possível salvar o lançamento.',
                color: 'red',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteId) return;
        setDeleting(true);
        try {
            await api.deleteCashFlowEntry(deleteId);
            notifications.show({
                title: 'Lançamento excluído',
                message: 'Registro removido do fluxo de caixa.',
                color: 'emerald',
            });
            setDeleteId(null);
            await loadData();
        } catch (err) {
            notifications.show({
                title: 'Erro ao excluir',
                message: err instanceof Error ? err.message : 'Não foi possível excluir o lançamento.',
                color: 'red',
            });
        } finally {
            setDeleting(false);
        }
    };

    const renderSourceBadge = (entry: CashFlowEntry) => {
        if (entry.source === 'Pedido' || entry.orderId) {
            return (
                <Badge size="xs" variant="light" color="blue" leftSection={<ShoppingCart size={10} />}>
                    {entry.orderId ? `Pedido #${entry.orderId}` : 'Pedido'}
                </Badge>
            );
        }
        if (entry.source === 'Importacao') {
            return (
                <Badge size="xs" variant="light" color="violet" leftSection={<Upload size={10} />}>
                    Importado
                </Badge>
            );
        }
        return (
            <Badge size="xs" variant="light" color="gray">
                Manual
            </Badge>
        );
    };

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center" wrap="wrap" gap="md">
                <Box>
                    <Title order={2}>Fluxo de Caixa</Title>
                    <Text size="sm" c="dimmed">
                        Controle financeiro de entradas, saídas e fechamento mensal integrado aos pedidos.
                    </Text>
                </Box>
                <Button leftSection={<Plus size={16} />} onClick={openCreateModal}>
                    Novo Lançamento
                </Button>
            </Group>

            {loadError && (
                <Alert color="red" icon={<AlertTriangle size={16} />} title="Erro ao carregar dados">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Text size="sm">{loadError}</Text>
                        <Button
                            size="xs"
                            variant="light"
                            color="red"
                            leftSection={<RefreshCw size={14} />}
                            onClick={loadData}
                        >
                            Tentar novamente
                        </Button>
                    </Group>
                </Alert>
            )}

            {/* Annual KPI Cards */}
            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                <Card withBorder radius="md" p="md">
                    <Group justify="space-between" wrap="nowrap">
                        <Box>
                            <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                                Entradas ({selectedYear})
                            </Text>
                            <Text fz={24} fw={900} c="emerald.7" mt={4}>
                                {formatCurrency(summary?.totalIncome || 0)}
                            </Text>
                        </Box>
                        <ArrowUpCircle size={28} color="#059669" />
                    </Group>
                </Card>

                <Card withBorder radius="md" p="md">
                    <Group justify="space-between" wrap="nowrap">
                        <Box>
                            <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                                Saídas ({selectedYear})
                            </Text>
                            <Text fz={24} fw={900} c="red.6" mt={4}>
                                {formatCurrency(summary?.totalExpense || 0)}
                            </Text>
                        </Box>
                        <ArrowDownCircle size={28} color="#dc2626" />
                    </Group>
                </Card>

                <Card withBorder radius="md" p="md">
                    <Group justify="space-between" wrap="nowrap">
                        <Box>
                            <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                                Saldo ({selectedYear})
                            </Text>
                            <Text
                                fz={24}
                                fw={900}
                                c={(summary?.totalBalance || 0) >= 0 ? 'emerald.7' : 'red.6'}
                                mt={4}
                            >
                                {formatCurrency(summary?.totalBalance || 0)}
                            </Text>
                        </Box>
                        <Wallet size={28} color="#64748b" />
                    </Group>
                </Card>
            </SimpleGrid>

            {/* Filters */}
            <Card withBorder radius="md" p="md">
                <Group gap="sm" wrap="wrap">
                    <Select
                        w={{ base: '100%', sm: 120 }}
                        label="Ano"
                        value={selectedYear}
                        onChange={(val) => setSelectedYear(val || String(currentYear))}
                        data={yearOptions}
                    />
                    <Select
                        w={{ base: '100%', sm: 170 }}
                        label="Mês"
                        value={selectedMonth}
                        onChange={(val) => setSelectedMonth(val || '')}
                        data={MONTH_OPTIONS}
                    />
                    <Select
                        w={{ base: '100%', sm: 150 }}
                        label="Tipo"
                        value={typeFilter}
                        onChange={(val) => setTypeFilter(val || '')}
                        data={[
                            { value: '', label: 'Todos' },
                            { value: 'Entrada', label: 'Entradas' },
                            { value: 'Saida', label: 'Saídas' },
                        ]}
                    />
                    <TextInput
                        label="Buscar"
                        placeholder="Descrição ou categoria..."
                        leftSection={<Search size={15} />}
                        value={search}
                        onChange={(e) => setSearch(e.currentTarget.value)}
                        w={{ base: '100%', sm: 'auto' }}
                        style={{ flex: 1, minWidth: 180 }}
                    />
                </Group>
            </Card>

            {/* Tabs: Lançamentos vs Resumo Mensal/Anual */}
            <Tabs defaultValue="entries">
                <Tabs.List mb="md">
                    <Tabs.Tab value="entries" leftSection={<Wallet size={15} />}>
                        Lançamentos ({entries.length})
                    </Tabs.Tab>
                    <Tabs.Tab value="summary" leftSection={<Calendar size={15} />}>
                        Resumo Mensal / Anual ({selectedYear})
                    </Tabs.Tab>
                </Tabs.List>

                <Tabs.Panel value="entries">
                    <Card withBorder radius="md" p="md">
                        {loading ? (
                            <Group justify="center" py="xl">
                                <Loader size="sm" />
                                <Text size="sm" c="dimmed">Carregando lançamentos...</Text>
                            </Group>
                        ) : entries.length === 0 ? (
                            <Stack align="center" py="xl" gap="xs">
                                <Text c="dimmed" ta="center">
                                    Nenhum lançamento encontrado para os filtros selecionados.
                                </Text>
                                <Button size="xs" variant="light" leftSection={<Plus size={14} />} onClick={openCreateModal}>
                                    Adicionar lançamento
                                </Button>
                            </Stack>
                        ) : (
                            <>
                                <Box visibleFrom="sm">
                                    <Table.ScrollContainer minWidth={640}>
                                        <Table highlightOnHover verticalSpacing="sm">
                                            <Table.Thead>
                                                <Table.Tr>
                                                    <Table.Th>Data</Table.Th>
                                                    <Table.Th>Descrição</Table.Th>
                                                    <Table.Th>Origem</Table.Th>
                                                    <Table.Th>Tipo</Table.Th>
                                                    <Table.Th style={{ textAlign: 'right' }}>Valor</Table.Th>
                                                    <Table.Th style={{ textAlign: 'right' }}>Ações</Table.Th>
                                                </Table.Tr>
                                            </Table.Thead>
                                            <Table.Tbody>
                                                {entries.map((entry) => {
                                                    const isIncome = entry.type !== 'Saida';
                                                    return (
                                                        <Table.Tr key={entry.id}>
                                                            <Table.Td style={{ whiteSpace: 'nowrap' }}>
                                                                {new Date(entry.date).toLocaleDateString('pt-BR')}
                                                            </Table.Td>
                                                            <Table.Td>
                                                                <Text fw={600} size="sm">{entry.description}</Text>
                                                                {entry.category && (
                                                                    <Text size="xs" c="dimmed">{entry.category}</Text>
                                                                )}
                                                            </Table.Td>
                                                            <Table.Td>{renderSourceBadge(entry)}</Table.Td>
                                                            <Table.Td>
                                                                <Badge
                                                                    size="sm"
                                                                    variant="light"
                                                                    color={isIncome ? 'emerald' : 'red'}
                                                                >
                                                                    {isIncome ? 'Entrada' : 'Saída'}
                                                                </Badge>
                                                            </Table.Td>
                                                            <Table.Td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                                                <Text fw={700} c={isIncome ? 'emerald.7' : 'red.6'}>
                                                                    {isIncome ? '+' : '-'} {formatCurrency(entry.amount)}
                                                                </Text>
                                                            </Table.Td>
                                                            <Table.Td>
                                                                <Group justify="flex-end" gap={4} wrap="nowrap">
                                                                    <Tooltip label="Editar">
                                                                        <ActionIcon
                                                                            variant="light"
                                                                            color="blue"
                                                                            size="md"
                                                                            aria-label="Editar"
                                                                            onClick={() => openEditModal(entry)}
                                                                        >
                                                                            <Pencil size={15} />
                                                                        </ActionIcon>
                                                                    </Tooltip>
                                                                    <Tooltip label="Excluir">
                                                                        <ActionIcon
                                                                            variant="light"
                                                                            color="red"
                                                                            size="md"
                                                                            aria-label="Excluir"
                                                                            onClick={() => setDeleteId(entry.id)}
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
                                </Box>

                                {/* Mobile Cards */}
                                <Stack hiddenFrom="sm" gap="sm">
                                    {entries.map((entry) => {
                                        const isIncome = entry.type !== 'Saida';
                                        return (
                                            <Card key={entry.id} withBorder radius="md" p="sm">
                                                <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                                                    <Box style={{ minWidth: 0 }}>
                                                        <Text fw={700} size="sm" truncate>{entry.description}</Text>
                                                        <Group gap={6} mt={4}>
                                                            <Text size="xs" c="dimmed">
                                                                {new Date(entry.date).toLocaleDateString('pt-BR')}
                                                            </Text>
                                                            {renderSourceBadge(entry)}
                                                        </Group>
                                                    </Box>
                                                    <Text fw={800} size="sm" c={isIncome ? 'emerald.7' : 'red.6'} style={{ flexShrink: 0 }}>
                                                        {isIncome ? '+' : '-'} {formatCurrency(entry.amount)}
                                                    </Text>
                                                </Group>
                                                <Group justify="flex-end" gap="xs" mt="xs">
                                                    <ActionIcon variant="light" color="blue" size="md" aria-label="Editar" onClick={() => openEditModal(entry)}>
                                                        <Pencil size={15} />
                                                    </ActionIcon>
                                                    <ActionIcon variant="light" color="red" size="md" aria-label="Excluir" onClick={() => setDeleteId(entry.id)}>
                                                        <Trash2 size={15} />
                                                    </ActionIcon>
                                                </Group>
                                            </Card>
                                        );
                                    })}
                                </Stack>
                            </>
                        )}
                    </Card>
                </Tabs.Panel>

                <Tabs.Panel value="summary">
                    <Card withBorder radius="md" p="md">
                        <Table.ScrollContainer minWidth={520}>
                            <Table highlightOnHover verticalSpacing="sm">
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Mês</Table.Th>
                                        <Table.Th style={{ textAlign: 'right' }}>Entradas</Table.Th>
                                        <Table.Th style={{ textAlign: 'right' }}>Saídas</Table.Th>
                                        <Table.Th style={{ textAlign: 'right' }}>Saldo</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {(summary?.months || []).map((m) => (
                                        <Table.Tr key={m.month}>
                                            <Table.Td fw={600}>{m.monthName}</Table.Td>
                                            <Table.Td style={{ textAlign: 'right' }}>
                                                <Text c="emerald.7" fw={600} size="sm">
                                                    {formatCurrency(m.income)}
                                                </Text>
                                            </Table.Td>
                                            <Table.Td style={{ textAlign: 'right' }}>
                                                <Text c="red.6" fw={600} size="sm">
                                                    {formatCurrency(m.expense)}
                                                </Text>
                                            </Table.Td>
                                            <Table.Td style={{ textAlign: 'right' }}>
                                                <Text fw={700} size="sm" c={m.balance >= 0 ? 'emerald.7' : 'red.6'}>
                                                    {formatCurrency(m.balance)}
                                                </Text>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                                <Table.Tfoot>
                                    <Table.Tr>
                                        <Table.Th>Total Anual ({selectedYear})</Table.Th>
                                        <Table.Th style={{ textAlign: 'right', color: '#059669' }}>
                                            {formatCurrency(summary?.totalIncome || 0)}
                                        </Table.Th>
                                        <Table.Th style={{ textAlign: 'right', color: '#dc2626' }}>
                                            {formatCurrency(summary?.totalExpense || 0)}
                                        </Table.Th>
                                        <Table.Th style={{ textAlign: 'right' }}>
                                            {formatCurrency(summary?.totalBalance || 0)}
                                        </Table.Th>
                                    </Table.Tr>
                                </Table.Tfoot>
                            </Table>
                        </Table.ScrollContainer>
                    </Card>
                </Tabs.Panel>
            </Tabs>

            {/* Create / Edit Entry Modal */}
            <Modal
                opened={modalOpened}
                onClose={handleRequestCloseModal}
                title={editingEntry ? 'Editar Lançamento' : 'Novo Lançamento'}
                centered
                closeOnClickOutside={false}
                closeOnEscape={false}
                withCloseButton={false}
            >
                <form onSubmit={handleSave}>
                    <Stack gap="sm">
                        <Box>
                            <Text size="xs" fw={600} mb={4}>Tipo de Lançamento</Text>
                            <SegmentedControl
                                fullWidth
                                value={form.type}
                                onChange={(val) => setForm({ ...form, type: val === 'Saida' ? 'Saida' : 'Entrada' })}
                                data={[
                                    { value: 'Entrada', label: 'Entrada (+)' },
                                    { value: 'Saida', label: 'Saída (-)' },
                                ]}
                            />
                        </Box>
                        <TextInput
                            label="Data"
                            type="date"
                            required
                            value={form.date}
                            onChange={(e) => setForm({ ...form, date: e.currentTarget.value })}
                        />
                        <TextInput
                            label="Descrição"
                            placeholder="Ex: Pedido bolo / Compra de embalagem"
                            required
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.currentTarget.value })}
                        />
                        <NumberInput
                            label="Valor (R$)"
                            placeholder="0,00"
                            decimalScale={2}
                            decimalSeparator=","
                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                            onPaste={handleDecimalPaste}
                            inputMode="decimal"
                            min={0.01}
                            required
                            value={form.amount}
                            onChange={(val) => setForm({ ...form, amount: val })}
                        />
                        <TextInput
                            label="Categoria (opcional)"
                            placeholder="Ex: Vendas, Insumos, Aluguel..."
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.currentTarget.value })}
                        />
                        <Group justify="flex-end" mt="md">
                            <Button variant="default" onClick={handleRequestCloseModal} disabled={saving}>
                                Cancelar
                            </Button>
                            <Button type="submit" loading={saving}>
                                Salvar
                            </Button>
                        </Group>
                    </Stack>
                </form>
            </Modal>

            <ConfirmModal
                opened={confirmDiscardOpen}
                onClose={() => setConfirmDiscardOpen(false)}
                onConfirm={() => {
                    setConfirmDiscardOpen(false);
                    setModalOpened(false);
                }}
                title="Descartar alterações?"
                message="Você tem alterações não salvas neste lançamento. Se fechar agora, os dados preenchidos serão perdidos."
                confirmLabel="Descartar"
            />

            <ConfirmModal
                opened={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={handleConfirmDelete}
                loading={deleting}
                title="Excluir Lançamento"
                message="Tem certeza que deseja excluir este lançamento do fluxo de caixa?"
                confirmLabel="Excluir"
            />
        </Stack>
    );
}

export default CashFlow;
