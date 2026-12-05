import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
    ActionIcon,
    Badge,
    Box,
    Button,
    Card,
    Center,
    Container,
    Divider,
    Drawer,
    Group,
    Image,
    Loader,
    SimpleGrid,
    Stack,
    Text,
    TextInput,
    Title,
} from '@mantine/core';
import {
    ChefHat,
    MessageCircle,
    Minus,
    Plus,
    Search,
    ShoppingBag,
    Sparkles,
    Store,
    Trash2,
    Weight,
} from 'lucide-react';
import { api, type PublicCatalog, type PublicCatalogItem } from '../services/api';
import { formatCurrency } from '../utils/format';

interface BagItem {
    item: PublicCatalogItem;
    quantity: number;
}

function formatCatalogWeight(grams: number): string | null {
    if (!grams || grams <= 0) return null;
    if (grams >= 1000) {
        return `~${(grams / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg`;
    }
    return `~${Math.round(grams).toLocaleString('pt-BR')} g`;
}

function normalizeWhatsAppNumber(raw?: string | null): string | null {
    if (!raw) return null;
    const digits = raw.replace(/\D/g, '');
    if (!digits) return null;
    if (digits.length === 10 || digits.length === 11) {
        return `55${digits}`;
    }
    return digits;
}

function PublicCatalogPage() {
    const { username } = useParams<{ username: string }>();
    const [catalog, setCatalog] = useState<PublicCatalog | null>(null);
    const [loading, setLoading] = useState(Boolean(username));
    const [error, setError] = useState<string | null>(username ? null : 'Vitrine não encontrada.');
    const [search, setSearch] = useState('');
    const [bag, setBag] = useState<Record<number, BagItem>>({});
    const [bagOpen, setBagOpen] = useState(false);

    useEffect(() => {
        if (!username) return;
        let active = true;

        const fetchCatalog = async () => {
            try {
                const res = await api.getPublicCatalog(username);
                if (!active) return;
                if (res.isSuccess && res.data) {
                    setCatalog(res.data);
                    setError(null);
                } else {
                    setError(res.message || 'Esta vitrine não está disponível no momento.');
                }
            } catch (err) {
                if (!active) return;
                setError(err instanceof Error ? err.message : 'Esta vitrine não está disponível no momento.');
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchCatalog();

        return () => {
            active = false;
        };
    }, [username]);

    const filteredItems = useMemo(() => {
        if (!catalog) return [];
        const q = search.trim().toLowerCase();
        if (!q) return catalog.items;
        return catalog.items.filter(
            (item) =>
                item.name.toLowerCase().includes(q) ||
                (item.description || '').toLowerCase().includes(q)
        );
    }, [catalog, search]);

    const bagEntries = useMemo(() => Object.values(bag), [bag]);
    const totalBagCount = useMemo(
        () => bagEntries.reduce((sum, entry) => sum + entry.quantity, 0),
        [bagEntries]
    );
    const totalBagValue = useMemo(
        () => bagEntries.reduce((sum, entry) => sum + entry.item.finalPrice * entry.quantity, 0),
        [bagEntries]
    );

    const whatsappPhone = normalizeWhatsAppNumber(catalog?.storeWhatsApp);

    const addToBag = (item: PublicCatalogItem) => {
        setBag((prev) => {
            const existing = prev[item.id];
            return {
                ...prev,
                [item.id]: {
                    item,
                    quantity: existing ? existing.quantity + 1 : 1,
                },
            };
        });
    };

    const updateBagQty = (itemId: number, delta: number) => {
        setBag((prev) => {
            const existing = prev[itemId];
            if (!existing) return prev;
            const nextQty = existing.quantity + delta;
            if (nextQty <= 0) {
                const clone = { ...prev };
                delete clone[itemId];
                return clone;
            }
            return {
                ...prev,
                [itemId]: { ...existing, quantity: nextQty },
            };
        });
    };

    const openWhatsAppMessage = (message: string) => {
        if (!whatsappPhone) return;
        const url = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const handleOrderSingleItem = (item: PublicCatalogItem) => {
        const msg = `Olá! Vi o cardápio da *${catalog?.storeName}* e gostaria de encomendar:\n\n• *1x ${item.name}* (${formatCurrency(item.finalPrice)})\n\nPoderia me informar a disponibilidade?`;
        openWhatsAppMessage(msg);
    };

    const handleSendBagOrder = () => {
        if (bagEntries.length === 0) return;
        const lines = bagEntries.map(
            ({ item, quantity }) =>
                `• *${quantity}x ${item.name}* — ${formatCurrency(item.finalPrice * quantity)}`
        );
        const msg = `Olá! Gostaria de fazer um pedido pelo cardápio da *${catalog?.storeName}*:\n\n${lines.join('\n')}\n\n*Total estimado: ${formatCurrency(totalBagValue)}*\n\nComo podemos combinar a entrega/retirada?`;
        openWhatsAppMessage(msg);
    };

    if (loading) {
        return (
            <Center mih="100dvh" style={{ background: '#faf7f2' }}>
                <Stack align="center" gap="sm">
                    <Loader color="emerald" size="md" />
                    <Text size="sm" c="dimmed">Preparando o cardápio...</Text>
                </Stack>
            </Center>
        );
    }

    if (error || !catalog) {
        return (
            <Center mih="100dvh" p="md" style={{ background: '#faf7f2' }}>
                <Card
                    withBorder
                    radius="xl"
                    p="xl"
                    maw={420}
                    w="100%"
                    shadow="sm"
                    style={{ background: '#ffffff', textAlign: 'center' }}
                >
                    <Stack align="center" gap="md">
                        <Box
                            style={{
                                width: 64,
                                height: 64,
                                borderRadius: '50%',
                                background: '#fef3c7',
                                color: '#b45309',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Store size={30} />
                        </Box>
                        <Title order={3} c="#1c1917">
                            Cardápio indisponível
                        </Title>
                        <Text size="sm" c="dimmed">
                            {error || 'Esta vitrine não está ativa no momento.'}
                        </Text>
                    </Stack>
                </Card>
            </Center>
        );
    }

    return (
        <Box
            mih="100dvh"
            pb={totalBagCount > 0 ? 110 : 56}
            style={{
                background: 'linear-gradient(180deg, #faf7f2 0%, #f5efe6 100%)',
                color: '#1c1917',
            }}
        >
            {/* Editorial Artisan Hero */}
            <Box
                style={{
                    background: 'linear-gradient(135deg, #1c1917 0%, #292524 55%, #064e3b 100%)',
                    color: '#ffffff',
                    position: 'relative',
                    overflow: 'hidden',
                }}
            >
                <Box
                    style={{
                        position: 'absolute',
                        top: -80,
                        right: -80,
                        width: 260,
                        height: 260,
                        borderRadius: '50%',
                        background: 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(16,185,129,0) 70%)',
                        pointerEvents: 'none',
                    }}
                />
                <Container size="lg" py={{ base: 36, sm: 52 }}>
                    <Stack align="center" ta="center" gap="sm" maw={660} mx="auto">
                        <Badge
                            size="md"
                            radius="xl"
                            variant="light"
                            color="emerald"
                            leftSection={<Sparkles size={13} />}
                            styles={{
                                root: {
                                    backgroundColor: 'rgba(16, 185, 129, 0.16)',
                                    color: '#a7f3d0',
                                    border: '1px solid rgba(167, 243, 208, 0.25)',
                                },
                            }}
                        >
                            Cardápio Artesanal Online
                        </Badge>

                        <Box
                            style={{
                                width: 64,
                                height: 64,
                                borderRadius: 20,
                                background: 'rgba(255, 255, 255, 0.1)',
                                border: '1px solid rgba(255, 255, 255, 0.18)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginTop: 4,
                            }}
                        >
                            <ChefHat size={32} color="#6ee7b7" />
                        </Box>

                        <Title
                            order={1}
                            fz={{ base: 28, sm: 38 }}
                            fw={800}
                            style={{ letterSpacing: '-0.02em', lineHeight: 1.15 }}
                        >
                            {catalog.storeName}
                        </Title>

                        {catalog.storeBio && (
                            <Text size="md" c="gray.3" lh={1.6} maw={540}>
                                {catalog.storeBio}
                            </Text>
                        )}

                        {whatsappPhone && (
                            <Button
                                mt="xs"
                                size="md"
                                radius="xl"
                                color="emerald"
                                leftSection={<MessageCircle size={18} />}
                                onClick={() =>
                                    openWhatsAppMessage(
                                        `Olá! Vi o cardápio da *${catalog.storeName}* e gostaria de tirar uma dúvida.`
                                    )
                                }
                                styles={{
                                    root: {
                                        boxShadow: '0 10px 25px -5px rgba(16, 185, 129, 0.4)',
                                    },
                                }}
                            >
                                Falar no WhatsApp
                            </Button>
                        )}
                    </Stack>
                </Container>
            </Box>

            {/* Search & Product Showcase */}
            <Container size="lg" mt={{ base: -22, sm: -26 }} style={{ position: 'relative', zIndex: 2 }}>
                <Card
                    radius="xl"
                    shadow="md"
                    p={{ base: 'sm', sm: 'md' }}
                    mb="xl"
                    style={{
                        background: '#ffffff',
                        border: '1px solid rgba(28, 25, 23, 0.08)',
                    }}
                >
                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                        <TextInput
                            placeholder="Buscar no cardápio..."
                            leftSection={<Search size={17} color="#78716c" />}
                            value={search}
                            onChange={(e) => setSearch(e.currentTarget.value)}
                            radius="xl"
                            size="md"
                            style={{ flex: 1, minWidth: 200 }}
                            styles={{
                                input: {
                                    backgroundColor: '#fafaf9',
                                    borderColor: '#e7e5e4',
                                },
                            }}
                        />
                        <Badge variant="light" color="gray" size="lg" radius="xl">
                            {filteredItems.length} {filteredItems.length === 1 ? 'opção' : 'opções'}
                        </Badge>
                    </Group>
                </Card>

                {filteredItems.length === 0 ? (
                    <Card
                        radius="xl"
                        p="xl"
                        ta="center"
                        style={{
                            background: '#ffffff',
                            border: '1px solid rgba(28, 25, 23, 0.06)',
                        }}
                    >
                        <Text c="dimmed" size="sm">
                            {catalog.items.length === 0
                                ? 'Nenhum item publicado neste cardápio ainda.'
                                : `Nenhum produto encontrado para "${search}".`}
                        </Text>
                    </Card>
                ) : (
                    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing={{ base: 'md', sm: 'lg' }}>
                        {filteredItems.map((item) => {
                            const weightLabel = formatCatalogWeight(item.finalWeight);
                            const qtyInBag = bag[item.id]?.quantity || 0;

                            return (
                                <Card
                                    key={item.id}
                                    radius="xl"
                                    p={0}
                                    shadow="sm"
                                    style={{
                                        background: '#ffffff',
                                        border: '1px solid rgba(28, 25, 23, 0.07)',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        transition: 'transform 180ms ease, box-shadow 180ms ease',
                                    }}
                                >
                                    {/* Featured Product Photo */}
                                    <Box style={{ position: 'relative', height: 220, background: '#f5efe6' }}>
                                        {item.imageUrl ? (
                                            <Image
                                                src={item.imageUrl}
                                                alt={item.name}
                                                h={220}
                                                w="100%"
                                                fit="cover"
                                            />
                                        ) : (
                                            <Center h="100%">
                                                <Stack align="center" gap={6} c="#a8a29e">
                                                    <ChefHat size={38} strokeWidth={1.5} />
                                                    <Text size="xs">Foto em breve</Text>
                                                </Stack>
                                            </Center>
                                        )}

                                        {weightLabel && (
                                            <Badge
                                                size="sm"
                                                radius="xl"
                                                leftSection={<Weight size={11} />}
                                                style={{
                                                    position: 'absolute',
                                                    top: 12,
                                                    left: 12,
                                                    backgroundColor: 'rgba(28, 25, 23, 0.78)',
                                                    color: '#fafaf9',
                                                    backdropFilter: 'blur(6px)',
                                                }}
                                            >
                                                {weightLabel}
                                            </Badge>
                                        )}

                                        {qtyInBag > 0 && (
                                            <Badge
                                                size="md"
                                                radius="xl"
                                                color="emerald"
                                                style={{
                                                    position: 'absolute',
                                                    top: 12,
                                                    right: 12,
                                                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                                                }}
                                            >
                                                {qtyInBag} na sacola
                                            </Badge>
                                        )}
                                    </Box>

                                    {/* Card Details */}
                                    <Stack gap="xs" p="lg" style={{ flex: 1 }} justify="space-between">
                                        <Box>
                                            <Title order={4} fz={18} fw={700} c="#1c1917" lh={1.25}>
                                                {item.name}
                                            </Title>
                                            {item.description && (
                                                <Text size="sm" c="#57534e" mt={6} lh={1.5} lineClamp={3}>
                                                    {item.description}
                                                </Text>
                                            )}
                                        </Box>

                                        <Box mt="xs">
                                            <Divider color="#f5f5f4" mb="sm" />
                                            <Group justify="space-between" align="center" mb="sm">
                                                <Box>
                                                    <Text size="11px" fw={600} c="#78716c" tt="uppercase">
                                                        {item.yield > 1 ? 'Valor unitário' : 'Valor'}
                                                    </Text>
                                                    <Text fz={22} fw={800} c="#059669" lh={1.1}>
                                                        {formatCurrency(item.finalPrice)}
                                                    </Text>
                                                </Box>

                                                {qtyInBag > 0 ? (
                                                    <Group gap={6}>
                                                        <ActionIcon
                                                            variant="light"
                                                            color="gray"
                                                            radius="xl"
                                                            size="lg"
                                                            aria-label="Diminuir quantidade"
                                                            onClick={() => updateBagQty(item.id, -1)}
                                                        >
                                                            <Minus size={15} />
                                                        </ActionIcon>
                                                        <Text fw={700} size="sm" w={22} ta="center">
                                                            {qtyInBag}
                                                        </Text>
                                                        <ActionIcon
                                                            variant="filled"
                                                            color="emerald"
                                                            radius="xl"
                                                            size="lg"
                                                            aria-label="Aumentar quantidade"
                                                            onClick={() => updateBagQty(item.id, 1)}
                                                        >
                                                            <Plus size={15} />
                                                        </ActionIcon>
                                                    </Group>
                                                ) : (
                                                    <Button
                                                        radius="xl"
                                                        variant="light"
                                                        color="emerald"
                                                        size="sm"
                                                        leftSection={<Plus size={15} />}
                                                        onClick={() => addToBag(item)}
                                                    >
                                                        Adicionar
                                                    </Button>
                                                )}
                                            </Group>

                                            {whatsappPhone && (
                                                <Button
                                                    fullWidth
                                                    radius="xl"
                                                    color="emerald"
                                                    variant="filled"
                                                    size="sm"
                                                    leftSection={<MessageCircle size={15} />}
                                                    onClick={() => handleOrderSingleItem(item)}
                                                >
                                                    Pedir no WhatsApp
                                                </Button>
                                            )}
                                        </Box>
                                    </Stack>
                                </Card>
                            );
                        })}
                    </SimpleGrid>
                )}

                <Text size="xs" c="#a8a29e" ta="center" mt={40}>
                    Cardápio digital criado com <strong>Preciffica</strong>
                </Text>
            </Container>

            {/* Floating Bag Bar */}
            {totalBagCount > 0 && (
                <Box
                    style={{
                        position: 'fixed',
                        bottom: 16,
                        left: 16,
                        right: 16,
                        zIndex: 100,
                        display: 'flex',
                        justifyContent: 'center',
                        pointerEvents: 'none',
                    }}
                >
                    <Button
                        size="lg"
                        radius="xl"
                        color="dark"
                        onClick={() => setBagOpen(true)}
                        style={{
                            pointerEvents: 'auto',
                            width: '100%',
                            maxWidth: 460,
                            backgroundColor: '#1c1917',
                            boxShadow: '0 16px 35px rgba(28, 25, 23, 0.32)',
                            paddingLeft: 20,
                            paddingRight: 20,
                        }}
                    >
                        <Group justify="space-between" w="100%" wrap="nowrap">
                            <Group gap="xs" wrap="nowrap">
                                <ShoppingBag size={19} color="#6ee7b7" />
                                <Text fw={700} size="sm">
                                    Ver sacola ({totalBagCount})
                                </Text>
                            </Group>
                            <Text fw={800} size="sm" c="#6ee7b7">
                                {formatCurrency(totalBagValue)}
                            </Text>
                        </Group>
                    </Button>
                </Box>
            )}

            {/* Shopping Bag Drawer */}
            <Drawer
                opened={bagOpen}
                onClose={() => setBagOpen(false)}
                position="right"
                size="md"
                title={
                    <Group gap="xs">
                        <ShoppingBag size={18} color="#059669" />
                        <Text fw={700}>Sua Sacola</Text>
                    </Group>
                }
            >
                <Stack gap="md" h="100%" justify="space-between">
                    <Stack gap="sm">
                        {bagEntries.length === 0 ? (
                            <Text size="sm" c="dimmed" ta="center" py="xl">
                                Sua sacola está vazia.
                            </Text>
                        ) : (
                            bagEntries.map(({ item, quantity }) => (
                                <Card key={item.id} withBorder radius="md" p="sm">
                                    <Group justify="space-between" wrap="nowrap" align="center">
                                        <Box style={{ minWidth: 0, flex: 1 }}>
                                            <Text fw={600} size="sm" truncate>
                                                {item.name}
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                                {formatCurrency(item.finalPrice)} cada
                                            </Text>
                                        </Box>
                                        <Group gap={6} wrap="nowrap">
                                            <ActionIcon
                                                variant="light"
                                                color="gray"
                                                size="sm"
                                                onClick={() => updateBagQty(item.id, -1)}
                                            >
                                                <Minus size={13} />
                                            </ActionIcon>
                                            <Text size="sm" fw={700} w={20} ta="center">
                                                {quantity}
                                            </Text>
                                            <ActionIcon
                                                variant="light"
                                                color="emerald"
                                                size="sm"
                                                onClick={() => updateBagQty(item.id, 1)}
                                            >
                                                <Plus size={13} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="subtle"
                                                color="red"
                                                size="sm"
                                                onClick={() => updateBagQty(item.id, -quantity)}
                                            >
                                                <Trash2 size={14} />
                                            </ActionIcon>
                                        </Group>
                                    </Group>
                                </Card>
                            ))
                        )}
                    </Stack>

                    {bagEntries.length > 0 && (
                        <Stack gap="sm" pt="md" style={{ borderTop: '1px solid #e7e5e4' }}>
                            <Group justify="space-between">
                                <Text fw={600} size="sm">Total estimado</Text>
                                <Text fw={800} size="lg" c="emerald.7">
                                    {formatCurrency(totalBagValue)}
                                </Text>
                            </Group>
                            {whatsappPhone ? (
                                <Button
                                    size="md"
                                    radius="xl"
                                    color="emerald"
                                    fullWidth
                                    leftSection={<MessageCircle size={18} />}
                                    onClick={handleSendBagOrder}
                                >
                                    Enviar pedido no WhatsApp
                                </Button>
                            ) : (
                                <Text size="xs" c="dimmed" ta="center">
                                    Esta loja ainda não cadastrou um número de WhatsApp.
                                </Text>
                            )}
                            <Button
                                variant="subtle"
                                color="gray"
                                size="xs"
                                onClick={() => {
                                    setBag({});
                                    setBagOpen(false);
                                }}
                            >
                                Limpar sacola
                            </Button>
                        </Stack>
                    )}
                </Stack>
            </Drawer>
        </Box>
    );
}

export default PublicCatalogPage;
