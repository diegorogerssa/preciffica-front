import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
    ActionIcon,
    Badge,
    Box,
    Button,
    Card,
    Center,
    Checkbox,
    Container,
    Divider,
    Drawer,
    Group,
    Image,
    Loader,
    Modal,
    NumberInput,
    Popover,
    Radio,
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
import {
    api,
    type PublicCatalog,
    type PublicCatalogCategory,
    type PublicCatalogItem,
    type StoreCheckoutField,
} from '../services/api';
import { getStorefrontTheme } from '../constants/storefrontThemes';
import { ResponsiveSelect } from '../components/ResponsiveSelect';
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
    const [checkoutValues, setCheckoutValues] = useState<Record<string, string | string[]>>({});
    const [checkoutErrors, setCheckoutErrors] = useState<Record<string, string>>({});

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

                    // Pre-initialize first option for radio fields that are optional/defaulted
                    const initial: Record<string, string | string[]> = {};
                    for (const field of res.data.checkoutFields || []) {
                        if (field.type === 'checkbox') {
                            initial[field.id] = [];
                        } else if (field.type === 'radio' && field.options.length > 0 && !field.required) {
                            initial[field.id] = field.options[0];
                        } else {
                            initial[field.id] = '';
                        }
                    }
                    setCheckoutValues(initial);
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

    const theme = useMemo(() => getStorefrontTheme(catalog?.storeTheme), [catalog?.storeTheme]);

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

    const categoriesList = useMemo<PublicCatalogCategory[]>(() => {
        if (!catalog) return [{ name: 'Todos', imageUrl: null }];
        if (catalog.categoryDetails && catalog.categoryDetails.length > 0) {
            return [{ name: 'Todos', imageUrl: null }, ...catalog.categoryDetails];
        }
        const fallbackNames = catalog.categories && catalog.categories.length > 0
            ? catalog.categories
            : Array.from(
                new Set(
                    catalog.items
                        .map((i) => i.category?.trim())
                        .filter((c): c is string => Boolean(c))
                )
            ).sort((a, b) => a.localeCompare(b, 'pt-BR'));

        return [
            { name: 'Todos', imageUrl: null },
            ...fallbackNames.map((name) => ({ name, imageUrl: null })),
        ];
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

    const setFieldValue = (fieldId: string, val: string | string[]) => {
        setCheckoutValues((prev) => ({ ...prev, [fieldId]: val }));
        if (checkoutErrors[fieldId]) {
            setCheckoutErrors((prev) => {
                const next = { ...prev };
                delete next[fieldId];
                return next;
            });
        }
    };

    const handleSendBagOrder = () => {
        if (bagEntries.length === 0) return;

        const fields = catalog?.checkoutFields || [];
        const errors: Record<string, string> = {};
        const detailLines: string[] = [];

        for (const field of fields) {
            const raw = checkoutValues[field.id];
            const isEmpty = Array.isArray(raw)
                ? raw.length === 0
                : !String(raw ?? '').trim();

            if (field.required && isEmpty) {
                errors[field.id] = `Preencha "${field.label}".`;
                continue;
            }

            if (!isEmpty) {
                const displayVal = Array.isArray(raw)
                    ? raw.join(', ')
                    : field.type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(String(raw))
                        ? String(raw).split('-').reverse().join('/')
                        : String(raw).trim();
                detailLines.push(`• *${field.label}:* ${displayVal}`);
            }
        }

        if (Object.keys(errors).length > 0) {
            setCheckoutErrors(errors);
            return;
        }

        const itemLines = bagEntries.flatMap(({ item, quantity }) => [
            `• *${quantity}x ${item.name}*`,
            `  ${formatCurrency(item.finalPrice)} un. → *${formatCurrency(item.finalPrice * quantity)}*`,
        ]);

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
            parts.push('', '📌 *INFORMAÇÕES DO PEDIDO*', ...detailLines);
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

    const showBanner = catalog.showBanner ?? true;
    const showFeaturedSection = catalog.showFeaturedSection ?? true;

    const showFeaturedStrip =
        showFeaturedSection &&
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
                radius={20}
                p={0}
                shadow="xs"
                className="catalog-product-card"
                onClick={() => openDetailModal(item)}
                style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.cardBorder}`,
                    cursor: 'pointer',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    ...(horizontal
                        ? { minWidth: 174, maxWidth: 174, flex: '0 0 auto', scrollSnapAlign: 'start' }
                        : {}),
                }}
            >
                <Box>
                    <Box
                        style={{
                            position: 'relative',
                            height: horizontal ? 136 : 162,
                            overflow: 'hidden',
                            background: theme.accentSoft,
                        }}
                    >
                        {coverUrl ? (
                            <Image
                                src={coverUrl}
                                alt={item.name}
                                h={horizontal ? 136 : 162}
                                w="100%"
                                fit="cover"
                                className="catalog-card-img"
                            />
                        ) : (
                            <Center h="100%">
                                <ChefHat size={34} color={theme.muted} strokeWidth={1.5} />
                            </Center>
                        )}

                        {gallery.length > 1 && (
                            <Badge
                                size="xs"
                                radius="xl"
                                leftSection={<Images size={10} />}
                                style={{
                                    position: 'absolute',
                                    top: 9,
                                    left: 9,
                                    backgroundColor: 'rgba(20, 20, 22, 0.72)',
                                    color: '#FFFFFF',
                                    backdropFilter: 'blur(4px)',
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
                                top: 9,
                                right: 9,
                                backgroundColor: 'rgba(255, 255, 255, 0.94)',
                                color: isFav ? '#EF4444' : '#78716C',
                                boxShadow: '0 2px 10px rgba(0,0,0,0.14)',
                            }}
                        >
                            <Heart size={13} fill={isFav ? '#EF4444' : 'none'} />
                        </ActionIcon>
                    </Box>

                    <Box px={12} pt={10}>
                        {item.category && (
                            <Text fz={10} fw={700} tt="uppercase" c={theme.accent} lh={1.2} mb={2} truncate>
                                {item.category}
                            </Text>
                        )}
                        <Text
                            fw={700}
                            fz={14}
                            c={theme.text}
                            lh={1.28}
                            lineClamp={2}
                            style={{ minHeight: 36 }}
                        >
                            {item.name}
                        </Text>
                    </Box>
                </Box>

                <Group justify="space-between" align="center" px={12} pb={12} pt={8} wrap="nowrap" gap={4}>
                    <Text fz={16} fw={900} c={theme.priceColor} style={{ whiteSpace: 'nowrap' }}>
                        {formatCurrency(item.finalPrice)}
                    </Text>

                    {qtyInBag > 0 ? (
                        <Group
                            gap={3}
                            wrap="nowrap"
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                background: theme.primary,
                                borderRadius: 999,
                                padding: '2px 4px',
                            }}
                        >
                            <ActionIcon
                                size={24}
                                radius="xl"
                                variant="transparent"
                                c={theme.primaryText}
                                aria-label="Diminuir quantidade"
                                onClick={() => updateBagQty(item.id, -1)}
                            >
                                <Minus size={12} strokeWidth={2.5} />
                            </ActionIcon>
                            <Text fz={12} fw={800} c={theme.primaryText} w={16} ta="center">
                                {qtyInBag}
                            </Text>
                            <ActionIcon
                                size={24}
                                radius="xl"
                                variant="transparent"
                                c={theme.primaryText}
                                aria-label="Aumentar quantidade"
                                onClick={() => updateBagQty(item.id, 1)}
                            >
                                <Plus size={12} strokeWidth={2.5} />
                            </ActionIcon>
                        </Group>
                    ) : (
                        <ActionIcon
                            size={34}
                            radius="xl"
                            aria-label={`Adicionar ${item.name} à sacola`}
                            onClick={(e) => {
                                e.stopPropagation();
                                addToBag(item, 1);
                            }}
                            style={{
                                backgroundColor: theme.primary,
                                color: theme.primaryText,
                                boxShadow: '0 3px 10px rgba(0, 0, 0, 0.14)',
                            }}
                        >
                            <Plus size={16} strokeWidth={2.5} />
                        </ActionIcon>
                    )}
                </Group>
            </Card>
        );
    };

    const renderCheckoutField = (field: StoreCheckoutField) => {
        const val = checkoutValues[field.id];
        const fieldErr = checkoutErrors[field.id];

        switch (field.type) {
            case 'textarea':
                return (
                    <Textarea
                        key={field.id}
                        label={field.label}
                        placeholder={field.placeholder || undefined}
                        required={field.required}
                        error={fieldErr}
                        size="xs"
                        minRows={2}
                        value={typeof val === 'string' ? val : ''}
                        onChange={(e) => setFieldValue(field.id, e.currentTarget.value)}
                    />
                );
            case 'number':
                return (
                    <NumberInput
                        key={field.id}
                        label={field.label}
                        placeholder={field.placeholder || undefined}
                        required={field.required}
                        error={fieldErr}
                        size="xs"
                        inputMode="numeric"
                        value={typeof val === 'string' && val !== '' ? Number(val) : ''}
                        onChange={(num) => setFieldValue(field.id, num === '' ? '' : String(num))}
                    />
                );
            case 'date':
                return (
                    <TextInput
                        key={field.id}
                        type="date"
                        label={field.label}
                        required={field.required}
                        error={fieldErr}
                        size="xs"
                        value={typeof val === 'string' ? val : ''}
                        onChange={(e) => setFieldValue(field.id, e.currentTarget.value)}
                    />
                );
            case 'select':
                return (
                    <ResponsiveSelect
                        key={field.id}
                        label={field.label}
                        modalTitle={field.label}
                        required={field.required}
                        error={fieldErr}
                        size="xs"
                        data={field.options}
                        value={typeof val === 'string' && val ? val : null}
                        onChange={(selected) => setFieldValue(field.id, selected || '')}
                    />
                );
            case 'radio':
                return (
                    <Radio.Group
                        key={field.id}
                        label={field.label}
                        required={field.required}
                        error={fieldErr}
                        size="xs"
                        value={typeof val === 'string' ? val : ''}
                        onChange={(selected) => setFieldValue(field.id, selected)}
                    >
                        <Group gap="sm" mt={6} wrap="wrap">
                            {field.options.map((opt) => (
                                <Radio key={opt} value={opt} label={opt} size="xs" color="emerald" />
                            ))}
                        </Group>
                    </Radio.Group>
                );
            case 'checkbox':
                return (
                    <Checkbox.Group
                        key={field.id}
                        label={field.label}
                        required={field.required}
                        error={fieldErr}
                        size="xs"
                        value={Array.isArray(val) ? val : []}
                        onChange={(selected) => setFieldValue(field.id, selected)}
                    >
                        <Group gap="sm" mt={6} wrap="wrap">
                            {field.options.map((opt) => (
                                <Checkbox key={opt} value={opt} label={opt} size="xs" color="emerald" />
                            ))}
                        </Group>
                    </Checkbox.Group>
                );
            case 'text':
            default:
                return (
                    <TextInput
                        key={field.id}
                        label={field.label}
                        placeholder={field.placeholder || undefined}
                        required={field.required}
                        error={fieldErr}
                        size="xs"
                        value={typeof val === 'string' ? val : ''}
                        onChange={(e) => setFieldValue(field.id, e.currentTarget.value)}
                    />
                );
        }
    };

    const detailGallery = detailItem ? getItemGallery(detailItem) : [];
    const safeDetailIndex = detailGallery.length > 0 ? Math.min(detailImageIndex, detailGallery.length - 1) : 0;
    const detailActiveUrl = detailGallery[safeDetailIndex];
    const detailWeightLabel = detailItem ? formatCatalogWeight(detailItem.finalWeight) : null;

    return (
        <Box
            mih="100dvh"
            pb={totalBagCount > 0 ? 104 : 48}
            style={{
                background: theme.pageBg,
                color: theme.text,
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
                                w={50}
                                h={50}
                                radius="xl"
                                fit="cover"
                                style={{ border: `2px solid ${theme.primary}`, flexShrink: 0 }}
                            />
                        ) : (
                            <Box
                                style={{
                                    width: 50,
                                    height: 50,
                                    borderRadius: '50%',
                                    background: theme.accentSoft,
                                    border: `2px solid ${theme.primary}`,
                                    color: theme.accent,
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
                                c={theme.text}
                                lh={1.15}
                                lineClamp={1}
                            >
                                {catalog.storeName}
                            </Title>
                            <Text size="xs" c={theme.muted} truncate>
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
                                    backgroundColor: theme.cardBg,
                                    color: '#059669',
                                    border: `1px solid ${theme.cardBorder}`,
                                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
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
                                    backgroundColor: theme.cardBg,
                                    color: theme.text,
                                    border: `1px solid ${theme.cardBorder}`,
                                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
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
                                        backgroundColor: theme.accent,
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
                        background: theme.cardBg,
                        borderRadius: 999,
                        border: `1px solid ${theme.cardBorder}`,
                        boxShadow: '0 4px 14px rgba(0, 0, 0, 0.05)',
                    }}
                >
                    <Group justify="space-between" wrap="nowrap" gap="xs">
                        <TextInput
                            variant="unstyled"
                            placeholder="Buscar bolos, doces ou itens..."
                            leftSection={<Search size={18} color={theme.muted} />}
                            value={search}
                            onChange={(e) => setSearch(e.currentTarget.value)}
                            style={{ flex: 1 }}
                            styles={{
                                input: {
                                    fontSize: 14,
                                    color: theme.text,
                                },
                            }}
                        />
                        <Divider orientation="vertical" color={theme.cardBorder} my={6} />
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
                                        color: onlyFavorites || sortBy !== 'featured' ? theme.accent : theme.muted,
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

                {/* 3. Professional Full-Bleed Hero Banner (Conditional) */}
                {showBanner && (
                    <Box
                        mb="lg"
                        mih={{ base: 205, sm: 285 }}
                        style={{
                            position: 'relative',
                            borderRadius: 24,
                            background: theme.heroBg,
                            border: `1px solid ${theme.heroBorder}`,
                            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.08)',
                            overflow: 'hidden',
                            display: 'flex',
                            alignItems: 'center',
                        }}
                    >
                        {heroImageUrl ? (
                            <Box
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    bottom: 0,
                                    right: 0,
                                    width: '72%',
                                    backgroundImage: `url(${heroImageUrl})`,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center center',
                                }}
                            />
                        ) : (
                            <Center style={{ position: 'absolute', right: 32, opacity: 0.2 }}>
                                <Cake size={120} color={theme.accent} strokeWidth={1.4} />
                            </Center>
                        )}

                        {/* Smooth editorial gradient scrim merging photo & text */}
                        <Box
                            style={{
                                position: 'absolute',
                                inset: 0,
                                background: `linear-gradient(95deg, rgba(${theme.scrimColor}, 0.98) 0%, rgba(${theme.scrimColor}, 0.92) 38%, rgba(${theme.scrimColor}, 0.45) 64%, rgba(${theme.scrimColor}, 0.04) 100%)`,
                            }}
                        />

                        <Stack
                            gap={8}
                            p={{ base: 'lg', sm: 36 }}
                            style={{
                                position: 'relative',
                                zIndex: 2,
                                maxWidth: 480,
                            }}
                        >
                            <Text
                                fw={800}
                                fz={{ base: 13, sm: 15 }}
                                tt="uppercase"
                                c={theme.accent}
                                style={{ letterSpacing: '0.04em' }}
                            >
                                {catalog.storeBannerSubtitle || 'Bolos & Doces artesanais'}
                            </Text>
                            <Title
                                order={2}
                                fz={{ base: 26, sm: 40 }}
                                fw={900}
                                c={theme.text}
                                lh={1.06}
                                style={{ letterSpacing: '-0.025em' }}
                            >
                                {catalog.storeBannerTitle || 'A Vida é Mais Doce'}
                            </Title>
                            <Text size="sm" c={theme.muted} lineClamp={2} maw={360}>
                                {catalog.storeBio || 'Feito fresquinho com ingredientes selecionados sob encomenda.'}
                            </Text>
                            <Box mt={6}>
                                <Button
                                    size="md"
                                    radius="xl"
                                    rightSection={<ArrowRight size={16} />}
                                    onClick={scrollToCatalog}
                                    styles={{
                                        root: {
                                            backgroundColor: theme.primary,
                                            color: theme.primaryText,
                                            fontWeight: 800,
                                            boxShadow: '0 6px 16px rgba(0, 0, 0, 0.16)',
                                        },
                                    }}
                                >
                                    Pedir Agora
                                </Button>
                            </Box>
                        </Stack>
                    </Box>
                )}

                {/* 4. Horizontal Categories Strip (Custom Image or Default Icon) */}
                {categoriesList.length > 1 && (
                    <Box className="catalog-scroll-row" mb="lg">
                        {categoriesList.map((cat) => {
                            const isActive = selectedCategory.toLowerCase() === cat.name.toLowerCase();
                            const visual = getCategoryVisual(cat.name);
                            const IconComponent = visual.icon;

                            return (
                                <UnstyledButton
                                    key={cat.name}
                                    onClick={() => setSelectedCategory(cat.name)}
                                    style={{
                                        flex: '0 0 auto',
                                        minWidth: 88,
                                        maxWidth: 102,
                                        padding: '10px 8px',
                                        borderRadius: 18,
                                        backgroundColor: isActive ? theme.accentSoft : theme.cardBg,
                                        border: isActive ? `2px solid ${theme.accentBorder}` : `1px solid ${theme.cardBorder}`,
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: 6,
                                        transition: 'all 150ms ease',
                                    }}
                                >
                                    {cat.imageUrl ? (
                                        <Box
                                            style={{
                                                width: 46,
                                                height: 46,
                                                borderRadius: 14,
                                                overflow: 'hidden',
                                                border: `1px solid ${theme.cardBorder}`,
                                            }}
                                        >
                                            <Image src={cat.imageUrl} alt={cat.name} w={46} h={46} fit="cover" />
                                        </Box>
                                    ) : (
                                        <Center
                                            style={{
                                                width: 46,
                                                height: 46,
                                                borderRadius: 14,
                                                backgroundColor: visual.bg,
                                                color: visual.color,
                                            }}
                                        >
                                            <IconComponent size={22} strokeWidth={2} />
                                        </Center>
                                    )}
                                    <Text
                                        fz={11}
                                        fw={isActive ? 800 : 600}
                                        c={theme.text}
                                        ta="center"
                                        lh={1.15}
                                        lineClamp={1}
                                    >
                                        {cat.name}
                                    </Text>
                                </UnstyledButton>
                            );
                        })}
                    </Box>
                )}

                {/* 5. Mais Pedidos do Momento (Conditional) */}
                {showFeaturedStrip && (
                    <Box mb="xl">
                        <Group justify="space-between" align="center" mb="sm">
                            <Group gap={6} wrap="nowrap">
                                <Flame size={20} color={theme.accent} fill={theme.accent} />
                                <Title order={3} fz={{ base: 18, sm: 21 }} fw={800} c={theme.text}>
                                    Mais Pedidos do Momento
                                </Title>
                            </Group>
                            <UnstyledButton onClick={scrollToCatalog}>
                                <Group gap={4} c={theme.accent}>
                                    <Text size="xs" fw={700}>Ver todos</Text>
                                    <ArrowRight size={14} />
                                </Group>
                            </UnstyledButton>
                        </Group>

                        <Box className="catalog-scroll-row" hiddenFrom="sm">
                            {featuredItems.map((item) => renderProductCard(item, true))}
                        </Box>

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
                            borderRadius: 22,
                            background: theme.promoBg,
                            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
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
                                        backgroundColor: theme.promoBadgeBg,
                                        color: theme.promoBadgeText,
                                        borderRadius: 8,
                                        transform: 'rotate(-1.5deg)',
                                    }}
                                >
                                    <Text fz={12} fw={800}>
                                        Oferta Especial
                                    </Text>
                                </Box>
                                <Title order={3} fz={{ base: 20, sm: 26 }} fw={900} c={theme.promoTextColor} lh={1.15}>
                                    {catalog.storePromoTitle}
                                </Title>
                                {catalog.storePromoSubtitle && (
                                    <Text size="sm" fw={600} c={theme.promoTextColor} style={{ opacity: 0.9 }}>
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
                                                backgroundColor: theme.promoBadgeBg,
                                                color: theme.promoBadgeText,
                                                fontWeight: 700,
                                            },
                                        }}
                                    >
                                        Pedir Agora
                                    </Button>
                                </Box>
                            </Stack>

                            <Center
                                visibleFrom="xs"
                                style={{
                                    width: 72,
                                    height: 72,
                                    borderRadius: 20,
                                    backgroundColor: 'rgba(255, 255, 255, 0.35)',
                                    color: theme.promoBadgeBg,
                                }}
                            >
                                <Cake size={38} strokeWidth={1.8} />
                            </Center>
                        </Group>
                    </Box>
                )}

                {/* 7. Full Catalog Grid */}
                <Box id="catalogo-completo">
                    <Group justify="space-between" align="center" mb="sm">
                        <Group gap={6} wrap="nowrap">
                            <Store size={19} color={theme.accent} />
                            <Title order={3} fz={{ base: 18, sm: 21 }} fw={800} c={theme.text}>
                                {selectedCategory === 'Todos' ? 'Cardápio Completo' : selectedCategory}
                            </Title>
                        </Group>
                        <Badge
                            radius="xl"
                            size="md"
                            style={{ backgroundColor: theme.accentSoft, color: theme.accent, border: `1px solid ${theme.cardBorder}` }}
                        >
                            {filteredItems.length} {filteredItems.length === 1 ? 'opção' : 'opções'}
                        </Badge>
                    </Group>

                    {filteredItems.length === 0 ? (
                        <Card
                            radius={20}
                            p="xl"
                            ta="center"
                            style={{
                                background: theme.cardBg,
                                border: `1px solid ${theme.cardBorder}`,
                            }}
                        >
                            <Stack align="center" gap="xs">
                                <Text c={theme.muted} size="sm">
                                    {catalog.items.length === 0
                                        ? 'Nenhum item publicado neste cardápio ainda.'
                                        : 'Nenhum produto encontrado para os filtros selecionados.'}
                                </Text>
                                {(search || selectedCategory !== 'Todos' || onlyFavorites) && (
                                    <Button
                                        size="xs"
                                        radius="xl"
                                        onClick={() => {
                                            setSearch('');
                                            setSelectedCategory('Todos');
                                            setOnlyFavorites(false);
                                        }}
                                        style={{ backgroundColor: theme.primary, color: theme.primaryText }}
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

                <Text size="xs" c={theme.muted} ta="center" mt={36}>
                    Cardápio digital criado com <strong>Preciffica</strong>
                </Text>
            </Container>

            {/* Larger, Uncropped Professional Product Detail Modal */}
            <Modal
                opened={Boolean(detailItem)}
                onClose={() => setDetailItem(null)}
                centered
                size="xl"
                radius={24}
                padding={0}
                withCloseButton
                styles={{
                    header: { position: 'absolute', top: 10, right: 10, zIndex: 20, background: 'transparent' },
                    close: {
                        backgroundColor: 'rgba(255,255,255,0.92)',
                        color: '#1C1917',
                        borderRadius: '50%',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.16)',
                    },
                    content: {
                        overflow: 'hidden',
                        backgroundColor: theme.cardBg,
                        color: theme.text,
                    },
                }}
            >
                {detailItem && (
                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing={0}>
                        {/* Left column: Uncropped Image Stage + Thumbnails */}
                        <Box style={{ backgroundColor: theme.isDark ? '#141416' : '#FAF7F2', height: '100%', display: 'flex', flexDirection: 'column' }}>
                                <Box
                                    h={{ base: 300, sm: 360, md: 420 }}
                                    style={{
                                        position: 'relative',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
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
                                    {detailActiveUrl ? (
                                        <>
                                            {/* Soft blurred backdrop so full uncropped image sits cleanly */}
                                            <Box
                                                style={{
                                                    position: 'absolute',
                                                    inset: -20,
                                                    backgroundImage: `url(${detailActiveUrl})`,
                                                    backgroundSize: 'cover',
                                                    backgroundPosition: 'center',
                                                    filter: 'blur(22px)',
                                                    opacity: theme.isDark ? 0.22 : 0.28,
                                                    transform: 'scale(1.1)',
                                                }}
                                            />
                                            <img
                                                src={detailActiveUrl}
                                                alt={detailItem.name}
                                                style={{
                                                    position: 'relative',
                                                    zIndex: 1,
                                                    maxWidth: '100%',
                                                    maxHeight: '100%',
                                                    width: 'auto',
                                                    height: 'auto',
                                                    objectFit: 'contain',
                                                    padding: 12,
                                                    borderRadius: 16,
                                                }}
                                            />
                                        </>
                                    ) : (
                                        <Center h="100%">
                                            <ChefHat size={56} color={theme.muted} strokeWidth={1.4} />
                                        </Center>
                                    )}

                                    {detailGallery.length > 1 && (
                                        <>
                                            <ActionIcon
                                                radius="xl"
                                                size="lg"
                                                variant="filled"
                                                aria-label="Foto anterior"
                                                onClick={() =>
                                                    setDetailImageIndex((prev) => (prev - 1 + detailGallery.length) % detailGallery.length)
                                                }
                                                style={{
                                                    position: 'absolute',
                                                    top: '50%',
                                                    left: 12,
                                                    zIndex: 5,
                                                    transform: 'translateY(-50%)',
                                                    backgroundColor: 'rgba(255,255,255,0.9)',
                                                    color: '#1C1917',
                                                    boxShadow: '0 2px 10px rgba(0,0,0,0.16)',
                                                }}
                                            >
                                                <ChevronLeft size={19} />
                                            </ActionIcon>
                                            <ActionIcon
                                                radius="xl"
                                                size="lg"
                                                variant="filled"
                                                aria-label="Próxima foto"
                                                onClick={() =>
                                                    setDetailImageIndex((prev) => (prev + 1) % detailGallery.length)
                                                }
                                                style={{
                                                    position: 'absolute',
                                                    top: '50%',
                                                    right: 12,
                                                    zIndex: 5,
                                                    transform: 'translateY(-50%)',
                                                    backgroundColor: 'rgba(255,255,255,0.9)',
                                                    color: '#1C1917',
                                                    boxShadow: '0 2px 10px rgba(0,0,0,0.16)',
                                                }}
                                            >
                                                <ChevronRight size={19} />
                                            </ActionIcon>
                                            <Badge
                                                size="sm"
                                                radius="xl"
                                                style={{
                                                    position: 'absolute',
                                                    bottom: 12,
                                                    right: 12,
                                                    zIndex: 5,
                                                    backgroundColor: 'rgba(20, 20, 22, 0.78)',
                                                    color: '#FFFFFF',
                                                }}
                                            >
                                                {safeDetailIndex + 1} / {detailGallery.length}
                                            </Badge>
                                        </>
                                    )}
                                </Box>

                                {detailGallery.length > 1 && (
                                    <Group gap={8} p="sm" wrap="nowrap" style={{ overflowX: 'auto', borderTop: `1px solid ${theme.cardBorder}` }}>
                                        {detailGallery.map((url, idx) => (
                                            <UnstyledButton
                                                key={`${url}-${idx}`}
                                                onClick={() => setDetailImageIndex(idx)}
                                                style={{
                                                    borderRadius: 10,
                                                    overflow: 'hidden',
                                                    border: idx === safeDetailIndex ? `2.5px solid ${theme.accentBorder}` : `2px solid transparent`,
                                                    flexShrink: 0,
                                                    opacity: idx === safeDetailIndex ? 1 : 0.7,
                                                }}
                                            >
                                                <Image src={url} alt={`Miniatura ${idx + 1}`} w={56} h={56} fit="cover" />
                                            </UnstyledButton>
                                        ))}
                                    </Group>
                                )}
                            </Box>

                        {/* Right column: Product Info & Actions */}
                        <Stack gap="md" p={{ base: 'lg', md: 'xl' }} h="100%" justify="space-between">
                                <Stack gap="sm">
                                    <Group gap="xs" wrap="wrap">
                                        {detailItem.category && (
                                            <Badge
                                                radius="xl"
                                                size="md"
                                                style={{ backgroundColor: theme.accentSoft, color: theme.accent }}
                                            >
                                                {detailItem.category}
                                            </Badge>
                                        )}
                                        {detailWeightLabel && (
                                            <Badge variant="light" color="gray" radius="xl" size="md" leftSection={<Weight size={12} />}>
                                                {detailWeightLabel}
                                            </Badge>
                                        )}
                                    </Group>

                                    <Box>
                                        <Title order={2} fz={{ base: 22, md: 26 }} fw={800} c={theme.text} lh={1.2}>
                                            {detailItem.name}
                                        </Title>
                                        <Text fz={28} fw={900} c={theme.priceColor} mt={6}>
                                            {formatCurrency(detailItem.finalPrice)}
                                            {detailItem.yield > 1 && (
                                                <Text span size="xs" fw={500} c={theme.muted}> / unid.</Text>
                                            )}
                                        </Text>
                                    </Box>

                                    <Divider color={theme.cardBorder} />

                                    {detailItem.description ? (
                                        <Text size="sm" c={theme.muted} lh={1.65} style={{ whiteSpace: 'pre-line' }}>
                                            {detailItem.description}
                                        </Text>
                                    ) : (
                                        <Text size="sm" c={theme.muted} fs="italic">
                                            Preparado artesanalmente com ingredientes selecionados.
                                        </Text>
                                    )}
                                </Stack>

                                <Stack gap="sm" pt="md" style={{ borderTop: `1px solid ${theme.cardBorder}` }}>
                                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                                        <Group
                                            gap={8}
                                            px={12}
                                            py={6}
                                            style={{
                                                borderRadius: 999,
                                                backgroundColor: theme.accentSoft,
                                                border: `1px solid ${theme.cardBorder}`,
                                            }}
                                        >
                                            <ActionIcon
                                                size="sm"
                                                radius="xl"
                                                variant="subtle"
                                                c={theme.text}
                                                onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                                            >
                                                <Minus size={15} />
                                            </ActionIcon>
                                            <Text fw={800} size="sm" w={24} ta="center" c={theme.text}>
                                                {detailQty}
                                            </Text>
                                            <ActionIcon
                                                size="sm"
                                                radius="xl"
                                                variant="subtle"
                                                c={theme.text}
                                                onClick={() => setDetailQty((q) => q + 1)}
                                            >
                                                <Plus size={15} />
                                            </ActionIcon>
                                        </Group>

                                        <Button
                                            radius="xl"
                                            size="md"
                                            style={{
                                                flex: 1,
                                                backgroundColor: theme.primary,
                                                color: theme.primaryText,
                                                fontWeight: 800,
                                            }}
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
                            </Stack>
                    </SimpleGrid>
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
                            boxShadow: '0 16px 35px rgba(0, 0, 0, 0.34)',
                            paddingLeft: 20,
                            paddingRight: 20,
                        }}
                    >
                        <Group justify="space-between" w="100%" wrap="nowrap">
                            <Group gap="xs" wrap="nowrap">
                                <ShoppingBag size={19} color={theme.primary} />
                                <Text fw={700} size="sm">
                                    Ver sacola ({totalBagCount})
                                </Text>
                            </Group>
                            <Text fw={800} size="sm" c={theme.primary}>
                                {formatCurrency(totalBagValue)}
                            </Text>
                        </Group>
                    </Button>
                </Box>
            )}

            {/* Shopping Bag Drawer with Dynamic Configured Checkout Fields */}
            <Drawer
                opened={bagOpen}
                onClose={() => setBagOpen(false)}
                position="right"
                size="md"
                title={
                    <Group gap="xs">
                        <ShoppingBag size={18} color={theme.accent} />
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
                                ))}

                                {catalog.checkoutFields && catalog.checkoutFields.length > 0 && (
                                    <>
                                        <Divider label="Informações do pedido" labelPosition="left" mt="xs" />
                                        <Stack gap="sm">
                                            {catalog.checkoutFields.map(renderCheckoutField)}
                                        </Stack>
                                    </>
                                )}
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
