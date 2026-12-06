import { useEffect, useMemo, useRef, useState } from 'react';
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
    Modal,
    Popover,
    SegmentedControl,
    Select,
    SimpleGrid,
    Stack,
    Switch,
    Text,
    Textarea,
    TextInput,
    Title,
    UnstyledButton,
} from '@mantine/core';
import {
    ArrowRight,
    Cake,
    Candy,
    ChefHat,
    ChevronLeft,
    ChevronRight,
    Coffee,
    Cookie,
    CupSoda,
    Flame,
    Gift,
    Heart,
    IceCreamCone,
    Images,
    LayoutGrid,
    MessageCircle,
    Minus,
    Pizza,
    Plus,
    Search,
    ShoppingBag,
    SlidersHorizontal,
    Sparkles,
    Store,
    Trash2,
    UtensilsCrossed,
    Weight,
} from 'lucide-react';
import { api, type PublicCatalog, type PublicCatalogItem } from '../services/api';
import { formatCurrency } from '../utils/format';

interface BagItem {
    item: PublicCatalogItem;
    quantity: number;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

interface CategoryVisual {
    icon: typeof Cake;
    bg: string;
    color: string;
}

function getCategoryVisual(category: string): CategoryVisual {
    const c = category.toLowerCase();
    if (c === 'todos') return { icon: LayoutGrid, bg: '#FEF9C3', color: '#B45309' };
    if (c.includes('bolo')) return { icon: Cake, bg: '#FCE7F3', color: '#DB2777' };
    if (c.includes('torta')) return { icon: UtensilsCrossed, bg: '#FFEDD5', color: '#EA580C' };
    if (c.includes('cupcake') || c.includes('muffin')) return { icon: Cookie, bg: '#FEF3C7', color: '#D97706' };
    if (c.includes('docinho') || c.includes('brigadeiro') || c.includes('trufa')) return { icon: Candy, bg: '#EDE9FE', color: '#7C3AED' };
    if (c.includes('sobremesa') || c.includes('sorvete') || c.includes('pudim')) return { icon: IceCreamCone, bg: '#E0F2FE', color: '#0284C7' };
    if (c.includes('kit') || c.includes('festa') || c.includes('combo')) return { icon: Gift, bg: '#DCFCE7', color: '#15803D' };
    if (c.includes('salgado') || c.includes('pizza')) return { icon: Pizza, bg: '#FEE2E2', color: '#DC2626' };
    if (c.includes('bebida') || c.includes('suco')) return { icon: CupSoda, bg: '#DBEAFE', color: '#2563EB' };
    if (c.includes('café') || c.includes('cafe')) return { icon: Coffee, bg: '#F3E8FF', color: '#9333EA' };
    return { icon: Sparkles, bg: '#F5F5F4', color: '#57534E' };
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

function getItemGallery(item: PublicCatalogItem): string[] {
    if (item.imageUrls && item.imageUrls.length > 0) {
        return item.imageUrls.filter((u) => Boolean(u && u.trim()));
    }
    return item.imageUrl ? [item.imageUrl] : [];
}

function PublicCatalogPage() {
    const { username } = useParams<{ username: string }>();
    const [catalog, setCatalog] = useState<PublicCatalog | null>(null);
    const [loading, setLoading] = useState(Boolean(username));
    const [error, setError] = useState<string | null>(username ? null : 'Vitrine não encontrada.');

    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
    const [sortBy, setSortBy] = useState<SortOption>('featured');
    const [onlyFavorites, setOnlyFavorites] = useState(false);
    const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);

    const [favorites, setFavorites] = useState<number[]>(() => {
        if (!username) return [];
        try {
            const raw = localStorage.getItem(`preciffica_fav_${username.toLowerCase()}`);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'number') : [];
        } catch {
            return [];
        }
    });

    const [bag, setBag] = useState<Record<number, BagItem>>({});
    const [bagOpen, setBagOpen] = useState(false);
    const [customerName, setCustomerName] = useState('');
    const [deliveryType, setDeliveryType] = useState('Retirada no local');
    const [orderNotes, setOrderNotes] = useState('');

    // Product detail modal + gallery carousel state
    const [detailItem, setDetailItem] = useState<PublicCatalogItem | null>(null);
    const [detailImageIndex, setDetailImageIndex] = useState(0);
    const [detailQty, setDetailQty] = useState(1);
    const touchStartX = useRef<number | null>(null);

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

    const toggleFavorite = (itemId: number) => {
        setFavorites((prev) => {
            const next = prev.includes(itemId)
                ? prev.filter((id) => id !== itemId)
                : [...prev, itemId];
            if (username) {
                try {
                    localStorage.setItem(`preciffica_fav_${username.toLowerCase()}`, JSON.stringify(next));
                } catch {
                    // ignore storage quota errors
                }
            }
            return next;
        });
    };

    const categories = useMemo(() => {
        if (!catalog) return ['Todos'];
        const apiCats = catalog.categories && catalog.categories.length > 0
            ? catalog.categories
            : Array.from(
                new Set(
                    catalog.items
                        .map((i) => i.category?.trim())
                        .filter((c): c is string => Boolean(c))
                )
            ).sort((a, b) => a.localeCompare(b, 'pt-BR'));
        return ['Todos', ...apiCats];
    }, [catalog]);

    const featuredItems = useMemo(() => {
        if (!catalog || catalog.items.length === 0) return [];
        const byId = new Map(catalog.items.map((item) => [item.id, item]));
        if (catalog.featuredItemIds && catalog.featuredItemIds.length > 0) {
            return catalog.featuredItemIds
                .map((id) => byId.get(id))
                .filter((item): item is PublicCatalogItem => Boolean(item));
        }
        return catalog.items.slice(0, 6);
    }, [catalog]);

    const featuredRankMap = useMemo(() => {
        const map = new Map<number, number>();
        (catalog?.featuredItemIds || []).forEach((id, idx) => map.set(id, idx));
        return map;
    }, [catalog]);

    const filteredItems = useMemo(() => {
        if (!catalog) return [];
        const q = search.trim().toLowerCase();
        const filtered = catalog.items.filter((item) => {
            if (selectedCategory !== 'Todos') {
                if ((item.category || '').trim().toLowerCase() !== selectedCategory.toLowerCase()) {
                    return false;
                }
            }
            if (onlyFavorites && !favorites.includes(item.id)) {
                return false;
            }
            if (q) {
                const matchesName = item.name.toLowerCase().includes(q);
                const matchesDesc = (item.description || '').toLowerCase().includes(q);
                const matchesCat = (item.category || '').toLowerCase().includes(q);
                if (!matchesName && !matchesDesc && !matchesCat) return false;
            }
            return true;
        });

        const sorted = [...filtered];
        sorted.sort((a, b) => {
            if (sortBy === 'price-asc') return a.finalPrice - b.finalPrice;
            if (sortBy === 'price-desc') return b.finalPrice - a.finalPrice;
            if (sortBy === 'name-asc') return a.name.localeCompare(b.name, 'pt-BR');
            const rankA = featuredRankMap.get(a.id) ?? 999;
            const rankB = featuredRankMap.get(b.id) ?? 999;
            if (rankA !== rankB) return rankA - rankB;
            return a.name.localeCompare(b.name, 'pt-BR');
        });
        return sorted;
    }, [catalog, search, selectedCategory, onlyFavorites, favorites, sortBy, featuredRankMap]);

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

    const addToBag = (item: PublicCatalogItem, qty = 1) => {
        setBag((prev) => {
            const existing = prev[item.id];
            return {
                ...prev,
                [item.id]: {
                    item,
                    quantity: existing ? existing.quantity + qty : qty,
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

    const openDetailModal = (item: PublicCatalogItem) => {
        setDetailItem(item);
        setDetailImageIndex(0);
        setDetailQty(1);
    };

    const openWhatsAppMessage = (message: string) => {
        if (!whatsappPhone) return;
        const url = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const handleOrderSingleItem = (item: PublicCatalogItem, qty = 1) => {
        const subtotal = item.finalPrice * qty;
        const msg = [
            `Olá, *${catalog?.storeName}*! 🍰`,
            'Vi o cardápio digital e gostaria de encomendar:',
            '',
            '📋 *ITEM SELECIONADO*',
            '────────────────────',
            `• *${qty}x ${item.name}*`,
            `  ${formatCurrency(item.finalPrice)} un. → *${formatCurrency(subtotal)}*`,
            '────────────────────',
            '',
            'Poderia me confirmar a disponibilidade e prazo?',
        ].join('\n');
        openWhatsAppMessage(msg);
    };

    const handleSendBagOrder = () => {
        if (bagEntries.length === 0) return;
        const itemLines = bagEntries.flatMap(({ item, quantity }) => [
            `• *${quantity}x ${item.name}*`,
            `  ${formatCurrency(item.finalPrice)} un. → *${formatCurrency(item.finalPrice * quantity)}*`,
        ]);

        const detailLines: string[] = [];
        if (customerName.trim()) detailLines.push(`👤 *Cliente:* ${customerName.trim()}`);
        if (deliveryType.trim()) detailLines.push(`📍 *Recebimento:* ${deliveryType.trim()}`);
        if (orderNotes.trim()) detailLines.push(`📝 *Observação:* ${orderNotes.trim()}`);

        const parts = [
            `Olá, *${catalog?.storeName}*! 🍰`,
            'Gostaria de fazer um pedido pelo cardápio digital:',
            '',
            '📋 *RESUMO DO PEDIDO*',
            '────────────────────',
            ...itemLines,
            '────────────────────',
            `💰 *Total estimado: ${formatCurrency(totalBagValue)}*`,
        ];

        if (detailLines.length > 0) {
            parts.push('', ...detailLines);
        }

        parts.push('', 'Pode confirmar a disponibilidade? 😊');
        openWhatsAppMessage(parts.join('\n'));
    };

    const scrollToCatalog = () => {
        const el = document.getElementById('catalogo-completo');
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    if (loading) {
        return (
            <Center mih="100dvh" style={{ background: '#FCF9F0' }}>
                <Stack align="center" gap="sm">
                    <Loader color="yellow" size="md" />
                    <Text size="sm" c="#78716C">Preparando o cardápio...</Text>
                </Stack>
            </Center>
        );
    }

    if (error || !catalog) {
        return (
            <Center mih="100dvh" p="md" style={{ background: '#FCF9F0' }}>
                <Card
                    withBorder
                    radius="xl"
                    p="xl"
                    maw={420}
                    w="100%"
                    shadow="sm"
                    style={{ background: '#ffffff', textAlign: 'center', borderColor: '#EFEAE0' }}
                >
                    <Stack align="center" gap="md">
                        <Box
                            style={{
                                width: 64,
                                height: 64,
                                borderRadius: '50%',
                                background: '#FEF3C7',
                                color: '#B45309',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Store size={30} />
                        </Box>
                        <Title order={3} c="#1C1917">
                            Cardápio indisponível
                        </Title>
                        <Text size="sm" c="#78716C">
                            {error || 'Esta vitrine não está ativa no momento.'}
                        </Text>
                    </Stack>
                </Card>
            </Center>
        );
    }

    const logoUrl = catalog.storeLogoUrl || catalog.avatarUrl;
    const heroImageUrl =
        catalog.storeBannerImageUrl ||
        featuredItems.find((i) => getItemGallery(i).length > 0)?.imageUrl ||
        catalog.items.find((i) => getItemGallery(i).length > 0)?.imageUrl ||
        null;

    const showFeaturedStrip =
        featuredItems.length > 0 &&
        selectedCategory === 'Todos' &&
        !search.trim() &&
        !onlyFavorites;

    const renderProductCard = (item: PublicCatalogItem, horizontal = false) => {
        const gallery = getItemGallery(item);
        const coverUrl = gallery[0];
        const qtyInBag = bag[item.id]?.quantity || 0;
        const isFav = favorites.includes(item.id);

        return (
            <Card
                key={item.id}
                radius={18}
                p={10}
                shadow="xs"
                onClick={() => openDetailModal(item)}
                style={{
                    background: '#FFFFFF',
                    border: '1px solid #EFEAE0',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transition: 'transform 160ms ease, box-shadow 160ms ease',
                    ...(horizontal
                        ? { minWidth: 168, maxWidth: 168, flex: '0 0 auto', scrollSnapAlign: 'start' }
                        : {}),
                }}
            >
                <Box>
                    <Box
                        style={{
                            position: 'relative',
                            height: horizontal ? 124 : 146,
                            borderRadius: 14,
                            overflow: 'hidden',
                            background: '#F5EFE6',
                        }}
                    >
                        {coverUrl ? (
                            <Image
                                src={coverUrl}
                                alt={item.name}
                                h={horizontal ? 124 : 146}
                                w="100%"
                                fit="cover"
                            />
                        ) : (
                            <Center h="100%">
                                <ChefHat size={32} color="#A8A29E" strokeWidth={1.5} />
                            </Center>
                        )}

                        {gallery.length > 1 && (
                            <Badge
                                size="xs"
                                radius="xl"
                                leftSection={<Images size={10} />}
                                style={{
                                    position: 'absolute',
                                    top: 7,
                                    left: 7,
                                    backgroundColor: 'rgba(28, 25, 23, 0.72)',
                                    color: '#FFFFFF',
                                }}
                            >
                                {gallery.length}
                            </Badge>
                        )}

                        <ActionIcon
                            variant="filled"
                            radius="xl"
                            size="sm"
                            aria-label={isFav ? 'Remover dos favoritos' : 'Favoritar produto'}
                            onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(item.id);
                            }}
                            style={{
                                position: 'absolute',
                                top: 7,
                                right: 7,
                                backgroundColor: 'rgba(255, 255, 255, 0.92)',
                                color: isFav ? '#EF4444' : '#78716C',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                            }}
                        >
                            <Heart size={13} fill={isFav ? '#EF4444' : 'none'} />
                        </ActionIcon>
                    </Box>

                    <Text
                        fw={700}
                        fz={14}
                        c="#1C1917"
                        mt={8}
                        lh={1.25}
                        lineClamp={2}
                        style={{ minHeight: 35 }}
                    >
                        {item.name}
                    </Text>
                </Box>

                <Group justify="space-between" align="center" mt={8} wrap="nowrap" gap={4}>
                    <Text fz={15} fw={800} c="#1C1917" style={{ whiteSpace: 'nowrap' }}>
                        {formatCurrency(item.finalPrice)}
                    </Text>

                    {qtyInBag > 0 ? (
                        <Group
                            gap={4}
                            wrap="nowrap"
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                background: '#FACC15',
                                borderRadius: 999,
                                padding: '2px 4px',
                            }}
                        >
                            <ActionIcon
                                size={22}
                                radius="xl"
                                variant="transparent"
                                c="#1C1917"
                                aria-label="Diminuir quantidade"
                                onClick={() => updateBagQty(item.id, -1)}
                            >
                                <Minus size={12} strokeWidth={2.5} />
                            </ActionIcon>
                            <Text fz={12} fw={800} c="#1C1917" w={14} ta="center">
                                {qtyInBag}
                            </Text>
                            <ActionIcon
                                size={22}
                                radius="xl"
                                variant="transparent"
                                c="#1C1917"
                                aria-label="Aumentar quantidade"
                                onClick={() => updateBagQty(item.id, 1)}
                            >
                                <Plus size={12} strokeWidth={2.5} />
                            </ActionIcon>
                        </Group>
                    ) : (
                        <ActionIcon
                            size={32}
                            radius="xl"
                            aria-label={`Adicionar ${item.name} à sacola`}
                            onClick={(e) => {
                                e.stopPropagation();
                                addToBag(item, 1);
                            }}
                            style={{
                                backgroundColor: '#FACC15',
                                color: '#1C1917',
                                boxShadow: '0 2px 6px rgba(234, 179, 8, 0.35)',
                            }}
                        >
                            <Plus size={16} strokeWidth={2.5} />
                        </ActionIcon>
                    )}
                </Group>
            </Card>
        );
    };

    const detailGallery = detailItem ? getItemGallery(detailItem) : [];
    const safeDetailIndex = detailGallery.length > 0 ? Math.min(detailImageIndex, detailGallery.length - 1) : 0;
    const detailWeightLabel = detailItem ? formatCatalogWeight(detailItem.finalWeight) : null;

    return (
        <Box
            mih="100dvh"
            pb={totalBagCount > 0 ? 104 : 48}
            style={{
                background: '#FCF9F0',
                color: '#1C1917',
            }}
        >
            <Container size="lg" pt={{ base: 'sm', sm: 'md' }}>
                {/* 1. Compact Brand Header */}
                <Group justify="space-between" align="center" mb="md" wrap="nowrap" gap="sm">
                    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                        {logoUrl ? (
                            <Image
                                src={logoUrl}
                                alt={catalog.storeName}
                                w={48}
                                h={48}
                                radius="xl"
                                fit="cover"
                                style={{ border: '2px solid #FACC15', flexShrink: 0 }}
                            />
                        ) : (
                            <Box
                                style={{
                                    width: 48,
                                    height: 48,
                                    borderRadius: '50%',
                                    background: '#FEF9C3',
                                    border: '2px solid #FACC15',
                                    color: '#B45309',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                }}
                            >
                                <ChefHat size={24} />
                            </Box>
                        )}
                        <Box style={{ minWidth: 0 }}>
                            <Title
                                order={1}
                                fz={{ base: 20, sm: 24 }}
                                fw={800}
                                c="#1C1917"
                                lh={1.15}
                                lineClamp={1}
                            >
                                {catalog.storeName}
                            </Title>
                            <Text size="xs" c="#78716C" truncate>
                                {catalog.storeBio || 'Doces e bolos artesanais feitos com carinho'}
                            </Text>
                        </Box>
                    </Group>

                    <Group gap="xs" wrap="nowrap">
                        {whatsappPhone && (
                            <ActionIcon
                                size={42}
                                radius="xl"
                                variant="filled"
                                aria-label="Falar no WhatsApp"
                                onClick={() =>
                                    openWhatsAppMessage(
                                        `Olá, *${catalog.storeName}*! Vi o cardápio digital e gostaria de tirar uma dúvida.`
                                    )
                                }
                                style={{
                                    backgroundColor: '#FFFFFF',
                                    color: '#059669',
                                    border: '1px solid #EFEAE0',
                                    boxShadow: '0 2px 8px rgba(28, 25, 23, 0.06)',
                                }}
                            >
                                <MessageCircle size={19} />
                            </ActionIcon>
                        )}
                        <Box style={{ position: 'relative' }}>
                            <ActionIcon
                                size={42}
                                radius="xl"
                                variant="filled"
                                aria-label="Abrir sacola"
                                onClick={() => setBagOpen(true)}
                                style={{
                                    backgroundColor: '#FFFFFF',
                                    color: '#1C1917',
                                    border: '1px solid #EFEAE0',
                                    boxShadow: '0 2px 8px rgba(28, 25, 23, 0.06)',
                                }}
                            >
                                <ShoppingBag size={19} />
                            </ActionIcon>
                            {totalBagCount > 0 && (
                                <Badge
                                    size="xs"
                                    circle
                                    style={{
                                        position: 'absolute',
                                        top: -4,
                                        right: -4,
                                        backgroundColor: '#EA580C',
                                        color: '#FFFFFF',
                                        fontWeight: 800,
                                    }}
                                >
                                    {totalBagCount}
                                </Badge>
                            )}
                        </Box>
                    </Group>
                </Group>

                {/* 2. Pill Search Bar + Filter Popover */}
                <Box
                    mb="md"
                    px="sm"
                    py={6}
                    style={{
                        background: '#FFFFFF',
                        borderRadius: 999,
                        border: '1px solid #EFEAE0',
                        boxShadow: '0 4px 14px rgba(28, 25, 23, 0.05)',
                    }}
                >
                    <Group justify="space-between" wrap="nowrap" gap="xs">
                        <TextInput
                            variant="unstyled"
                            placeholder="Buscar bolos, doces ou itens..."
                            leftSection={<Search size={18} color="#78716C" />}
                            value={search}
                            onChange={(e) => setSearch(e.currentTarget.value)}
                            style={{ flex: 1 }}
                            styles={{
                                input: {
                                    fontSize: 14,
                                    color: '#1C1917',
                                },
                            }}
                        />
                        <Divider orientation="vertical" color="#E7E5E4" my={6} />
                        <Popover
                            opened={filterPopoverOpen}
                            onChange={setFilterPopoverOpen}
                            position="bottom-end"
                            width={250}
                            radius="lg"
                            shadow="md"
                        >
                            <Popover.Target>
                                <ActionIcon
                                    variant="subtle"
                                    radius="xl"
                                    size="lg"
                                    aria-label="Filtrar e ordenar cardápio"
                                    onClick={() => setFilterPopoverOpen((o) => !o)}
                                    style={{
                                        color: onlyFavorites || sortBy !== 'featured' ? '#EA580C' : '#57534E',
                                    }}
                                >
                                    <SlidersHorizontal size={18} />
                                </ActionIcon>
                            </Popover.Target>
                            <Popover.Dropdown p="md">
                                <Stack gap="sm">
                                    <Select
                                        label="Ordenar por"
                                        size="xs"
                                        value={sortBy}
                                        onChange={(v) => setSortBy((v as SortOption) || 'featured')}
                                        data={[
                                            { value: 'featured', label: 'Mais pedidos' },
                                            { value: 'price-asc', label: 'Menor preço' },
                                            { value: 'price-desc', label: 'Maior preço' },
                                            { value: 'name-asc', label: 'Ordem alfabética (A–Z)' },
                                        ]}
                                    />
                                    <Switch
                                        label="Mostrar apenas favoritos"
                                        size="xs"
                                        color="red"
                                        checked={onlyFavorites}
                                        onChange={(e) => setOnlyFavorites(e.currentTarget.checked)}
                                    />
                                    {(onlyFavorites || sortBy !== 'featured' || selectedCategory !== 'Todos' || search) && (
                                        <Button
                                            size="compact-xs"
                                            variant="subtle"
                                            color="gray"
                                            onClick={() => {
                                                setSortBy('featured');
                                                setOnlyFavorites(false);
                                                setSelectedCategory('Todos');
                                                setSearch('');
                                                setFilterPopoverOpen(false);
                                            }}
                                        >
                                            Limpar filtros
                                        </Button>
                                    )}
                                </Stack>
                            </Popover.Dropdown>
                        </Popover>
                    </Group>
                </Box>

                {/* 3. Hero Banner Card */}
                <Box
                    mb="lg"
                    p={{ base: 'md', sm: 'xl' }}
                    style={{
                        borderRadius: 22,
                        background: 'linear-gradient(135deg, #FBF6E8 0%, #F4E9CE 100%)',
                        border: '1px solid #EDE0C2',
                        boxShadow: '0 6px 20px rgba(180, 83, 9, 0.06)',
                        overflow: 'hidden',
                    }}
                >
                    <Group justify="space-between" align="center" wrap="nowrap" gap="md">
                        <Stack gap={6} style={{ flex: 1, minWidth: 0 }}>
                            <Text
                                fw={700}
                                fz={{ base: 13, sm: 15 }}
                                c="#EA580C"
                                lh={1.2}
                            >
                                {catalog.storeBannerSubtitle || 'Bolos & Doces artesanais'}
                            </Text>
                            <Title
                                order={2}
                                fz={{ base: 24, sm: 34 }}
                                fw={900}
                                c="#1C1917"
                                lh={1.08}
                                style={{ letterSpacing: '-0.02em' }}
                            >
                                {catalog.storeBannerTitle || 'A Vida é Mais Doce'}
                            </Title>
                            <Text size="xs" c="#57534E" lineClamp={2} maw={380}>
                                {catalog.storeBio || 'Feito fresquinho com ingredientes selecionados.'}
                            </Text>
                            <Box mt={4}>
                                <Button
                                    size="sm"
                                    radius="xl"
                                    rightSection={<ArrowRight size={15} />}
                                    onClick={scrollToCatalog}
                                    styles={{
                                        root: {
                                            backgroundColor: '#FACC15',
                                            color: '#1C1917',
                                            fontWeight: 800,
                                            boxShadow: '0 4px 12px rgba(234, 179, 8, 0.35)',
                                        },
                                    }}
                                >
                                    Pedir Agora
                                </Button>
                            </Box>
                        </Stack>

                        {heroImageUrl ? (
                            <Box
                                style={{
                                    width: 'clamp(112px, 32vw, 220px)',
                                    height: 'clamp(112px, 28vw, 180px)',
                                    borderRadius: 18,
                                    overflow: 'hidden',
                                    flexShrink: 0,
                                    boxShadow: '0 10px 25px rgba(28, 25, 23, 0.14)',
                                    border: '3px solid rgba(255,255,255,0.85)',
                                }}
                            >
                                <Image
                                    src={heroImageUrl}
                                    alt={catalog.storeName}
                                    w="100%"
                                    h="100%"
                                    fit="cover"
                                />
                            </Box>
                        ) : (
                            <Center
                                style={{
                                    width: 112,
                                    height: 112,
                                    borderRadius: 20,
                                    background: 'rgba(255,255,255,0.6)',
                                    flexShrink: 0,
                                }}
                            >
                                <Cake size={44} color="#EA580C" strokeWidth={1.6} />
                            </Center>
                        )}
                    </Group>
                </Box>

                {/* 4. Horizontal Categories Strip */}
                {categories.length > 1 && (
                    <Box className="catalog-scroll-row" mb="lg">
                        {categories.map((cat) => {
                            const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
                            const visual = getCategoryVisual(cat);
                            const IconComponent = visual.icon;

                            return (
                                <UnstyledButton
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    style={{
                                        flex: '0 0 auto',
                                        minWidth: 82,
                                        maxWidth: 96,
                                        padding: '10px 8px',
                                        borderRadius: 16,
                                        backgroundColor: isActive ? '#FEF9C3' : '#FFFFFF',
                                        border: isActive ? '1.5px solid #CA8A04' : '1px solid #EFEAE0',
                                        boxShadow: '0 2px 8px rgba(28, 25, 23, 0.04)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: 6,
                                        transition: 'all 150ms ease',
                                    }}
                                >
                                    <Center
                                        style={{
                                            width: 40,
                                            height: 40,
                                            borderRadius: 12,
                                            backgroundColor: visual.bg,
                                            color: visual.color,
                                        }}
                                    >
                                        <IconComponent size={20} strokeWidth={2} />
                                    </Center>
                                    <Text
                                        fz={11}
                                        fw={isActive ? 800 : 600}
                                        c="#1C1917"
                                        ta="center"
                                        lh={1.15}
                                        lineClamp={1}
                                    >
                                        {cat}
                                    </Text>
                                </UnstyledButton>
                            );
                        })}
                    </Box>
                )}

                {/* 5. Mais Pedidos do Momento */}
                {showFeaturedStrip && (
                    <Box mb="xl">
                        <Group justify="space-between" align="center" mb="sm">
                            <Group gap={6} wrap="nowrap">
                                <Flame size={20} color="#EA580C" fill="#F97316" />
                                <Title order={3} fz={{ base: 17, sm: 20 }} fw={800} c="#1C1917">
                                    Mais Pedidos do Momento
                                </Title>
                            </Group>
                            <UnstyledButton onClick={scrollToCatalog}>
                                <Group gap={4} c="#EA580C">
                                    <Text size="xs" fw={700}>Ver todos</Text>
                                    <ArrowRight size={14} />
                                </Group>
                            </UnstyledButton>
                        </Group>

                        {/* Mobile horizontal carousel */}
                        <Box className="catalog-scroll-row" hiddenFrom="sm">
                            {featuredItems.map((item) => renderProductCard(item, true))}
                        </Box>

                        {/* Desktop grid */}
                        <SimpleGrid cols={{ sm: 3, md: 4 }} spacing="md" visibleFrom="sm">
                            {featuredItems.slice(0, 4).map((item) => renderProductCard(item, false))}
                        </SimpleGrid>
                    </Box>
                )}

                {/* 6. Conditional Promo Banner ("Oferta Especial") */}
                {catalog.storePromoTitle && catalog.storePromoTitle.trim() && (
                    <Box
                        mb="xl"
                        p={{ base: 'md', sm: 'lg' }}
                        style={{
                            borderRadius: 20,
                            background: 'linear-gradient(135deg, #FACC15 0%, #FDE047 100%)',
                            boxShadow: '0 8px 22px rgba(234, 179, 8, 0.25)',
                            overflow: 'hidden',
                        }}
                    >
                        <Group justify="space-between" align="center" wrap="nowrap" gap="md">
                            <Stack gap={6} style={{ flex: 1, minWidth: 0 }}>
                                <Box
                                    px="sm"
                                    py={3}
                                    w="fit-content"
                                    style={{
                                        backgroundColor: '#EA580C',
                                        color: '#FFFFFF',
                                        borderRadius: 8,
                                        transform: 'rotate(-1.5deg)',
                                    }}
                                >
                                    <Text fz={12} fw={800}>
                                        Oferta Especial
                                    </Text>
                                </Box>
                                <Title order={3} fz={{ base: 20, sm: 26 }} fw={900} c="#1C1917" lh={1.15}>
                                    {catalog.storePromoTitle}
                                </Title>
                                {catalog.storePromoSubtitle && (
                                    <Text size="sm" fw={600} c="#44403C">
                                        {catalog.storePromoSubtitle}
                                    </Text>
                                )}
                                <Box mt={2}>
                                    <Button
                                        size="xs"
                                        radius="xl"
                                        rightSection={<ArrowRight size={14} />}
                                        onClick={scrollToCatalog}
                                        styles={{
                                            root: {
                                                backgroundColor: '#EA580C',
                                                color: '#FFFFFF',
                                                fontWeight: 700,
                                            },
                                        }}
                                    >
                                        Pedir Agora
                                    </Button>
                                </Box>
                            </Stack>

                            <Group gap="xs" wrap="nowrap" visibleFrom="xs">
                                <Center
                                    style={{
                                        width: 68,
                                        height: 68,
                                        borderRadius: 20,
                                        backgroundColor: 'rgba(255, 255, 255, 0.45)',
                                        color: '#DB2777',
                                    }}
                                >
                                    <Cake size={36} strokeWidth={1.8} />
                                </Center>
                            </Group>
                        </Group>
                    </Box>
                )}

                {/* 7. Full Catalog Grid */}
                <Box id="catalogo-completo">
                    <Group justify="space-between" align="center" mb="sm">
                        <Group gap={6} wrap="nowrap">
                            <Store size={19} color="#EA580C" />
                            <Title order={3} fz={{ base: 17, sm: 20 }} fw={800} c="#1C1917">
                                {selectedCategory === 'Todos' ? 'Cardápio Completo' : selectedCategory}
                            </Title>
                        </Group>
                        <Badge variant="light" color="yellow" c="#92400E" radius="xl" size="md">
                            {filteredItems.length} {filteredItems.length === 1 ? 'opção' : 'opções'}
                        </Badge>
                    </Group>

                    {filteredItems.length === 0 ? (
                        <Card
                            radius={18}
                            p="xl"
                            ta="center"
                            style={{
                                background: '#FFFFFF',
                                border: '1px solid #EFEAE0',
                            }}
                        >
                            <Stack align="center" gap="xs">
                                <Text c="#78716C" size="sm">
                                    {catalog.items.length === 0
                                        ? 'Nenhum item publicado neste cardápio ainda.'
                                        : 'Nenhum produto encontrado para os filtros selecionados.'}
                                </Text>
                                {(search || selectedCategory !== 'Todos' || onlyFavorites) && (
                                    <Button
                                        size="xs"
                                        variant="light"
                                        color="yellow"
                                        c="#92400E"
                                        onClick={() => {
                                            setSearch('');
                                            setSelectedCategory('Todos');
                                            setOnlyFavorites(false);
                                        }}
                                    >
                                        Ver todos os produtos
                                    </Button>
                                )}
                            </Stack>
                        </Card>
                    ) : (
                        <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing={{ base: 'sm', sm: 'md' }}>
                            {filteredItems.map((item) => renderProductCard(item, false))}
                        </SimpleGrid>
                    )}
                </Box>

                <Text size="xs" c="#A8A29E" ta="center" mt={36}>
                    Cardápio digital criado com <strong>Preciffica</strong>
                </Text>
            </Container>

            {/* Product Detail Modal with Multi-Photo Carousel */}
            <Modal
                opened={Boolean(detailItem)}
                onClose={() => setDetailItem(null)}
                centered
                size="md"
                radius={22}
                padding={0}
                withCloseButton
                styles={{
                    header: { position: 'absolute', top: 8, right: 8, zIndex: 10, background: 'transparent' },
                    close: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: '50%' },
                }}
            >
                {detailItem && (
                    <Box>
                        <Box
                            style={{ position: 'relative', height: 270, background: '#F5EFE6' }}
                            onTouchStart={(e) => {
                                touchStartX.current = e.touches[0]?.clientX ?? null;
                            }}
                            onTouchEnd={(e) => {
                                if (touchStartX.current === null || detailGallery.length <= 1) return;
                                const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                                const diff = endX - touchStartX.current;
                                if (Math.abs(diff) > 40) {
                                    setDetailImageIndex((prev) =>
                                        diff < 0
                                            ? (prev + 1) % detailGallery.length
                                            : (prev - 1 + detailGallery.length) % detailGallery.length
                                    );
                                }
                                touchStartX.current = null;
                            }}
                        >
                            {detailGallery.length > 0 ? (
                                <Image
                                    src={detailGallery[safeDetailIndex]}
                                    alt={detailItem.name}
                                    h={270}
                                    w="100%"
                                    fit="cover"
                                />
                            ) : (
                                <Center h="100%">
                                    <ChefHat size={48} color="#A8A29E" strokeWidth={1.5} />
                                </Center>
                            )}

                            {detailGallery.length > 1 && (
                                <>
                                    <ActionIcon
                                        radius="xl"
                                        size="md"
                                        variant="filled"
                                        aria-label="Foto anterior"
                                        onClick={() =>
                                            setDetailImageIndex((prev) => (prev - 1 + detailGallery.length) % detailGallery.length)
                                        }
                                        style={{
                                            position: 'absolute',
                                            top: '50%',
                                            left: 10,
                                            transform: 'translateY(-50%)',
                                            backgroundColor: 'rgba(255,255,255,0.88)',
                                            color: '#1C1917',
                                        }}
                                    >
                                        <ChevronLeft size={18} />
                                    </ActionIcon>
                                    <ActionIcon
                                        radius="xl"
                                        size="md"
                                        variant="filled"
                                        aria-label="Próxima foto"
                                        onClick={() =>
                                            setDetailImageIndex((prev) => (prev + 1) % detailGallery.length)
                                        }
                                        style={{
                                            position: 'absolute',
                                            top: '50%',
                                            right: 10,
                                            transform: 'translateY(-50%)',
                                            backgroundColor: 'rgba(255,255,255,0.88)',
                                            color: '#1C1917',
                                        }}
                                    >
                                        <ChevronRight size={18} />
                                    </ActionIcon>
                                    <Badge
                                        size="sm"
                                        radius="xl"
                                        style={{
                                            position: 'absolute',
                                            bottom: 10,
                                            right: 10,
                                            backgroundColor: 'rgba(28, 25, 23, 0.75)',
                                            color: '#FFFFFF',
                                        }}
                                    >
                                        {safeDetailIndex + 1} / {detailGallery.length}
                                    </Badge>
                                </>
                            )}
                        </Box>

                        {detailGallery.length > 1 && (
                            <Group gap={6} px="lg" pt="sm" wrap="nowrap" style={{ overflowX: 'auto' }}>
                                {detailGallery.map((url, idx) => (
                                    <UnstyledButton
                                        key={`${url}-${idx}`}
                                        onClick={() => setDetailImageIndex(idx)}
                                        style={{
                                            borderRadius: 10,
                                            overflow: 'hidden',
                                            border: idx === safeDetailIndex ? '2px solid #CA8A04' : '2px solid transparent',
                                            flexShrink: 0,
                                        }}
                                    >
                                        <Image src={url} alt={`Miniatura ${idx + 1}`} w={52} h={52} fit="cover" />
                                    </UnstyledButton>
                                ))}
                            </Group>
                        )}

                        <Stack gap="sm" p="lg">
                            <Group gap="xs" wrap="wrap">
                                {detailItem.category && (
                                    <Badge variant="light" color="yellow" c="#92400E" radius="xl">
                                        {detailItem.category}
                                    </Badge>
                                )}
                                {detailWeightLabel && (
                                    <Badge variant="light" color="gray" radius="xl" leftSection={<Weight size={11} />}>
                                        {detailWeightLabel}
                                    </Badge>
                                )}
                            </Group>

                            <Box>
                                <Title order={3} fz={22} fw={800} c="#1C1917">
                                    {detailItem.name}
                                </Title>
                                <Text fz={22} fw={900} c="#059669" mt={2}>
                                    {formatCurrency(detailItem.finalPrice)}
                                    {detailItem.yield > 1 && (
                                        <Text span size="xs" fw={500} c="#78716C"> / unid.</Text>
                                    )}
                                </Text>
                            </Box>

                            {detailItem.description && (
                                <Text size="sm" c="#57534E" lh={1.6}>
                                    {detailItem.description}
                                </Text>
                            )}

                            <Divider color="#F5EFE6" my={4} />

                            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                                <Group
                                    gap={8}
                                    px={10}
                                    py={4}
                                    style={{
                                        borderRadius: 999,
                                        backgroundColor: '#FAF7F2',
                                        border: '1px solid #EFEAE0',
                                    }}
                                >
                                    <ActionIcon
                                        size="sm"
                                        radius="xl"
                                        variant="subtle"
                                        color="dark"
                                        onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                                    >
                                        <Minus size={14} />
                                    </ActionIcon>
                                    <Text fw={800} size="sm" w={22} ta="center">
                                        {detailQty}
                                    </Text>
                                    <ActionIcon
                                        size="sm"
                                        radius="xl"
                                        variant="subtle"
                                        color="dark"
                                        onClick={() => setDetailQty((q) => q + 1)}
                                    >
                                        <Plus size={14} />
                                    </ActionIcon>
                                </Group>

                                <Button
                                    radius="xl"
                                    size="md"
                                    style={{ flex: 1, backgroundColor: '#FACC15', color: '#1C1917', fontWeight: 800 }}
                                    leftSection={<ShoppingBag size={17} />}
                                    onClick={() => {
                                        addToBag(detailItem, detailQty);
                                        setDetailItem(null);
                                    }}
                                >
                                    Adicionar ({formatCurrency(detailItem.finalPrice * detailQty)})
                                </Button>
                            </Group>

                            {whatsappPhone && (
                                <Button
                                    fullWidth
                                    radius="xl"
                                    size="md"
                                    color="emerald"
                                    leftSection={<MessageCircle size={17} />}
                                    onClick={() => handleOrderSingleItem(detailItem, detailQty)}
                                >
                                    Pedir direto no WhatsApp
                                </Button>
                            )}
                        </Stack>
                    </Box>
                )}
            </Modal>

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
                        onClick={() => setBagOpen(true)}
                        style={{
                            pointerEvents: 'auto',
                            width: '100%',
                            maxWidth: 460,
                            backgroundColor: '#1C1917',
                            color: '#FFFFFF',
                            boxShadow: '0 16px 35px rgba(28, 25, 23, 0.32)',
                            paddingLeft: 20,
                            paddingRight: 20,
                        }}
                    >
                        <Group justify="space-between" w="100%" wrap="nowrap">
                            <Group gap="xs" wrap="nowrap">
                                <ShoppingBag size={19} color="#FACC15" />
                                <Text fw={700} size="sm">
                                    Ver sacola ({totalBagCount})
                                </Text>
                            </Group>
                            <Text fw={800} size="sm" c="#FACC15">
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
                        <ShoppingBag size={18} color="#EA580C" />
                        <Text fw={800}>Sua Sacola</Text>
                    </Group>
                }
            >
                <Stack gap="md" h="100%" justify="space-between">
                    <Stack gap="sm" style={{ overflowY: 'auto' }}>
                        {bagEntries.length === 0 ? (
                            <Text size="sm" c="dimmed" ta="center" py="xl">
                                Sua sacola está vazia. Escolha delícias do cardápio para adicionar!
                            </Text>
                        ) : (
                            <>
                                {bagEntries.map(({ item, quantity }) => (
                                    <Card key={item.id} withBorder radius="md" p="sm">
                                        <Group justify="space-between" wrap="nowrap" align="center">
                                            <Box style={{ minWidth: 0, flex: 1 }}>
                                                <Text fw={700} size="sm" truncate>
                                                    {item.name}
                                                </Text>
                                                <Text size="xs" c="dimmed">
                                                    {formatCurrency(item.finalPrice)} un. · Subtotal {formatCurrency(item.finalPrice * quantity)}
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
                                                    color="yellow"
                                                    c="#92400E"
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
                                ))}

                                <Divider label="Dados opcionais do pedido" labelPosition="left" mt="xs" />

                                <TextInput
                                    label="Seu nome"
                                    placeholder="Ex: Maria Silva"
                                    size="xs"
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.currentTarget.value)}
                                />

                                <Box>
                                    <Text size="xs" fw={500} mb={4}>Recebimento</Text>
                                    <SegmentedControl
                                        fullWidth
                                        size="xs"
                                        value={deliveryType}
                                        onChange={setDeliveryType}
                                        data={['Retirada no local', 'Entrega', 'A combinar']}
                                    />
                                </Box>

                                <Textarea
                                    label="Observação"
                                    placeholder="Ex: Recheio de ninho, horário desejado..."
                                    size="xs"
                                    minRows={2}
                                    value={orderNotes}
                                    onChange={(e) => setOrderNotes(e.currentTarget.value)}
                                />
                            </>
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
