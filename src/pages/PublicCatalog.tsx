import { useEffect, useMemo, useState } from 'react';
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
    Tooltip,
    UnstyledButton,
} from '@mantine/core';
import {
    ArrowRight,
    Cake,
    ChefHat,
    ChevronLeft,
    ChevronRight,
    Flame,
    Heart,
    Megaphone,
    MessageCircle,
    MessageCircleQuestion,
    Minus,
    Plus,
    Search,
    ShoppingBag,
    SlidersHorizontal,
    Store,
    Trash2,
} from 'lucide-react';
import {
    api,
    type PublicCatalog,
    type PublicCatalogCategory,
    type PublicCatalogItem,
    type StoreCheckoutField,
} from '../services/api';
import { getCategoryIconByKey } from '../constants/categoryIcons';
import { getContrastingTextColor, getStorefrontTheme } from '../constants/storefrontThemes';
import { CardImageCarousel } from '../components/CardImageCarousel';
import { CatalogProductDetailModal } from '../components/CatalogProductDetailModal';
import { ResponsiveSelect } from '../components/ResponsiveSelect';
import {
    buildBagWhatsAppMessage,
    buildProductQuestionWhatsAppMessage,
    buildSingleItemWhatsAppMessage,
} from '../utils/whatsappMessage';
import { formatCurrency } from '../utils/format';

interface BagItem {
    item: PublicCatalogItem;
    quantity: number;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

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

    // Product detail modal + hero carousel state
    const [detailItem, setDetailItem] = useState<PublicCatalogItem | null>(null);
    const [bannerSlideIdx, setBannerSlideIdx] = useState(0);
    const [bannerPaused, setBannerPaused] = useState(false);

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

    const theme = useMemo(
        () => getStorefrontTheme(catalog?.storeTheme, catalog?.storeCustomColors),
        [catalog?.storeTheme, catalog?.storeCustomColors]
    );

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
        const allEntry: PublicCatalogCategory = {
            name: 'Todos',
            iconKey: catalog?.storeAllCategoryIconKey || 'layout-grid',
            imageUrl: catalog?.storeAllCategoryImageUrl || null,
        };
        if (!catalog) return [allEntry];
        if (catalog.categoryDetails && catalog.categoryDetails.length > 0) {
            return [allEntry, ...catalog.categoryDetails];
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
            allEntry,
            ...fallbackNames.map((name) => ({ name, iconKey: null, imageUrl: null })),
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

    const bestSellerSet = useMemo(() => {
        if (!catalog) return new Set<number>();
        const ids =
            catalog.bestSellerItemIds && catalog.bestSellerItemIds.length > 0
                ? catalog.bestSellerItemIds
                : (catalog.featuredItemIds || []).slice(0, 3);
        return new Set(ids);
    }, [catalog]);

    const bannerSlides = useMemo(() => {
        if (!catalog) return [];
        const explicitlyFeatured = catalog.items.filter((i) => i.isFeatured);
        if (explicitlyFeatured.length > 0) return explicitlyFeatured;
        if (featuredItems.length > 0) return featuredItems;
        return catalog.items.slice(0, 5);
    }, [catalog, featuredItems]);

    useEffect(() => {
        if (!catalog || catalog.storeBannerMode !== 'featured-carousel' || bannerSlides.length <= 1 || bannerPaused) {
            return;
        }
        const timer = window.setInterval(() => {
            setBannerSlideIdx((prev) => (prev + 1) % bannerSlides.length);
        }, 5500);
        return () => window.clearInterval(timer);
    }, [catalog, bannerSlides.length, bannerPaused]);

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
    };

    const openWhatsAppMessage = (message: string) => {
        if (!whatsappPhone) return;
        const url = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const handleOrderSingleItem = (item: PublicCatalogItem, qty = 1) => {
        if (!catalog) return;
        const msg = buildSingleItemWhatsAppMessage({
            storeName: catalog.storeName,
            greeting: catalog.storeWhatsAppGreeting,
            item: { name: item.name, quantity: qty, unitPrice: item.finalPrice },
        });
        openWhatsAppMessage(msg);
    };

    const handleAskItemQuestion = (item: PublicCatalogItem) => {
        if (!catalog) return;
        const msg = buildProductQuestionWhatsAppMessage({
            storeName: catalog.storeName,
            greeting: catalog.storeWhatsAppGreeting,
            itemName: item.name,
        });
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
        if (bagEntries.length === 0 || !catalog) return;

        const fields = catalog.checkoutFields || [];
        const errors: Record<string, string> = {};

        for (const field of fields) {
            const raw = checkoutValues[field.id];
            const isEmpty = Array.isArray(raw)
                ? raw.length === 0
                : !String(raw ?? '').trim();

            if (field.required && isEmpty) {
                errors[field.id] = `Preencha "${field.label}".`;
            }
        }

        if (Object.keys(errors).length > 0) {
            setCheckoutErrors(errors);
            return;
        }

        const msg = buildBagWhatsAppMessage({
            storeName: catalog.storeName,
            greeting: catalog.storeWhatsAppGreeting,
            items: bagEntries.map(({ item, quantity }) => ({
                name: item.name,
                quantity,
                unitPrice: item.finalPrice,
            })),
            fields,
            values: checkoutValues,
        });
        openWhatsAppMessage(msg);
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
    const showBanner = catalog.showBanner ?? true;
    const showFeaturedSection = catalog.showFeaturedSection ?? true;
    const showBestSellerBadge = catalog.showBestSellerBadge ?? true;
    const showWeightAndYield = catalog.showWeightAndYield ?? true;
    const showProductQuestionButton = catalog.showProductQuestionButton ?? false;

    const bannerMode = catalog.storeBannerMode || 'custom';
    const linkedBannerRecipe =
        bannerMode === 'recipe' && catalog.storeBannerRecipeId
            ? catalog.items.find((i) => i.id === catalog.storeBannerRecipeId) || null
            : null;
    const safeSlideIdx = bannerSlides.length > 0 ? bannerSlideIdx % bannerSlides.length : 0;
    const activeBannerSlide =
        bannerMode === 'featured-carousel' && bannerSlides.length > 0
            ? bannerSlides[safeSlideIdx]
            : null;

    const heroTargetItem = activeBannerSlide || linkedBannerRecipe;
    const heroImageUrl =
        heroTargetItem
            ? (getItemGallery(heroTargetItem)[0] || catalog.storeBannerImageUrl || null)
            : (catalog.storeBannerImageUrl ||
               featuredItems.find((i) => getItemGallery(i).length > 0)?.imageUrl ||
               catalog.items.find((i) => getItemGallery(i).length > 0)?.imageUrl ||
               null);

    const heroSubtitle = heroTargetItem
        ? (heroTargetItem.category || catalog.storeBannerSubtitle || 'Destaque do Cardápio')
        : (catalog.storeBannerSubtitle || 'Bolos & Doces artesanais');

    const heroTitle = heroTargetItem
        ? heroTargetItem.name
        : (catalog.storeBannerTitle || 'A Vida é Mais Doce');

    const heroDescription = heroTargetItem
        ? (heroTargetItem.description ||
           `${formatCurrency(heroTargetItem.finalPrice)} · Feito fresquinho sob encomenda.`)
        : (catalog.storeBio || 'Feito fresquinho com ingredientes selecionados sob encomenda.');

    const showFeaturedStrip =
        showFeaturedSection &&
        featuredItems.length > 0 &&
        selectedCategory === 'Todos' &&
        !search.trim() &&
        !onlyFavorites;

    const renderProductCard = (item: PublicCatalogItem, horizontal = false) => {
        const gallery = getItemGallery(item);
        const qtyInBag = bag[item.id]?.quantity || 0;
        const isFav = favorites.includes(item.id);
        const isBestSeller = bestSellerSet.has(item.id);
        const weightLabel = formatCatalogWeight(item.finalWeight);

        return (
            <Card
                key={item.id}
                radius={20}
                p={0}
                shadow="xs"
                className="ml-card"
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
                        ? { minWidth: 180, maxWidth: 180, flex: '0 0 auto', scrollSnapAlign: 'start' }
                        : {}),
                }}
            >
                <Box>
                    <CardImageCarousel
                        images={gallery}
                        alt={item.name}
                        height={horizontal ? 142 : 170}
                        bgColor={theme.accentSoft}
                        fallbackIcon={<ChefHat size={34} color={theme.muted} strokeWidth={1.5} />}
                        topLeftSlot={
                            showBestSellerBadge && isBestSeller ? (
                                <Badge
                                    size="xs"
                                    radius="sm"
                                    leftSection={<Flame size={10} />}
                                    style={{
                                        backgroundColor: theme.accent,
                                        color: getContrastingTextColor(theme.accent),
                                        fontWeight: 800,
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                                    }}
                                >
                                    Mais pedido
                                </Badge>
                            ) : undefined
                        }
                        topRightSlot={
                            <ActionIcon
                                variant="filled"
                                radius="xl"
                                size="sm"
                                className={isFav ? 'ml-card-fav-btn is-favorited' : 'ml-card-fav-btn'}
                                aria-label={isFav ? 'Remover dos favoritos' : 'Favoritar produto'}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleFavorite(item.id);
                                }}
                                style={{
                                    backgroundColor: 'rgba(255, 255, 255, 0.94)',
                                    color: isFav ? '#EF4444' : '#78716C',
                                    boxShadow: '0 2px 10px rgba(0,0,0,0.16)',
                                }}
                            >
                                <Heart size={13} fill={isFav ? '#EF4444' : 'none'} />
                            </ActionIcon>
                        }
                    />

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
                        {showWeightAndYield && (weightLabel || item.yield > 1) && (
                            <Text fz={11} c={theme.muted} mt={3} truncate>
                                {[
                                    weightLabel,
                                    item.yield > 1 ? `Rende ${item.yield}` : null,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </Text>
                        )}
                    </Box>
                </Box>

                <Group justify="space-between" align="center" px={12} pb={12} pt={8} wrap="nowrap" gap={4}>
                    <Text fz={16} fw={900} c={theme.priceColor} style={{ whiteSpace: 'nowrap' }}>
                        {formatCurrency(item.finalPrice)}
                    </Text>

                    <Group gap={6} wrap="nowrap">
                        {whatsappPhone && showProductQuestionButton && (
                            <Tooltip label="Tirar dúvida no WhatsApp" withArrow>
                                <ActionIcon
                                    size={32}
                                    radius="xl"
                                    variant="light"
                                    color="emerald"
                                    aria-label={`Tirar dúvida sobre ${item.name} no WhatsApp`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleAskItemQuestion(item);
                                    }}
                                >
                                    <MessageCircleQuestion size={16} />
                                </ActionIcon>
                            </Tooltip>
                        )}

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

    return (
        <Box
            mih="100dvh"
            pb={totalBagCount > 0 ? 104 : 48}
            style={{
                background: theme.pageBg,
                color: theme.text,
            }}
        >
            {/* Top Announcement Bar (Conditional) */}
            {catalog.storeAnnouncementBar && catalog.storeAnnouncementBar.trim() && (
                <Box
                    px="md"
                    py={8}
                    style={{
                        backgroundColor: theme.accent,
                        color: getContrastingTextColor(theme.accent),
                        textAlign: 'center',
                    }}
                >
                    <Group justify="center" gap={6} wrap="nowrap">
                        <Megaphone size={14} style={{ flexShrink: 0 }} />
                        <Text fz={12} fw={700} lineClamp={1}>
                            {catalog.storeAnnouncementBar}
                        </Text>
                    </Group>
                </Box>
            )}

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

                {/* 3. Professional Full-Bleed Hero Banner (Custom / Connected Recipe / Featured Carousel) */}
                {showBanner && (
                    <Box
                        mb="lg"
                        mih={{ base: 205, sm: 285 }}
                        onMouseEnter={() => setBannerPaused(true)}
                        onMouseLeave={() => setBannerPaused(false)}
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
                                    transition: 'background-image 300ms ease',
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
                                {heroSubtitle}
                            </Text>
                            <Title
                                order={2}
                                fz={{ base: 26, sm: 38 }}
                                fw={900}
                                c={theme.text}
                                lh={1.06}
                                lineClamp={2}
                                style={{ letterSpacing: '-0.025em' }}
                            >
                                {heroTitle}
                            </Title>
                            <Text size="sm" c={theme.muted} lineClamp={2} maw={360}>
                                {heroDescription}
                            </Text>
                            <Box mt={6}>
                                <Button
                                    size="md"
                                    radius="xl"
                                    rightSection={<ArrowRight size={16} />}
                                    onClick={() => {
                                        if (heroTargetItem) {
                                            openDetailModal(heroTargetItem);
                                        } else {
                                            scrollToCatalog();
                                        }
                                    }}
                                    styles={{
                                        root: {
                                            backgroundColor: theme.primary,
                                            color: theme.primaryText,
                                            fontWeight: 800,
                                            boxShadow: '0 6px 16px rgba(0, 0, 0, 0.16)',
                                        },
                                    }}
                                >
                                    {heroTargetItem ? 'Ver Produto' : 'Pedir Agora'}
                                </Button>
                            </Box>
                        </Stack>

                        {bannerMode === 'featured-carousel' && bannerSlides.length > 1 && (
                            <>
                                <ActionIcon
                                    radius="xl"
                                    size="sm"
                                    variant="filled"
                                    aria-label="Slide anterior"
                                    onClick={() =>
                                        setBannerSlideIdx(
                                            (prev) => (prev - 1 + bannerSlides.length) % bannerSlides.length
                                        )
                                    }
                                    style={{
                                        position: 'absolute',
                                        top: '50%',
                                        right: 52,
                                        transform: 'translateY(-50%)',
                                        zIndex: 3,
                                        backgroundColor: 'rgba(255, 255, 255, 0.88)',
                                        color: '#1C1917',
                                    }}
                                >
                                    <ChevronLeft size={15} />
                                </ActionIcon>
                                <ActionIcon
                                    radius="xl"
                                    size="sm"
                                    variant="filled"
                                    aria-label="Próximo slide"
                                    onClick={() =>
                                        setBannerSlideIdx((prev) => (prev + 1) % bannerSlides.length)
                                    }
                                    style={{
                                        position: 'absolute',
                                        top: '50%',
                                        right: 14,
                                        transform: 'translateY(-50%)',
                                        zIndex: 3,
                                        backgroundColor: 'rgba(255, 255, 255, 0.88)',
                                        color: '#1C1917',
                                    }}
                                >
                                    <ChevronRight size={15} />
                                </ActionIcon>
                                <Group
                                    gap={6}
                                    style={{
                                        position: 'absolute',
                                        bottom: 12,
                                        right: 18,
                                        zIndex: 3,
                                        backgroundColor: 'rgba(15, 23, 42, 0.45)',
                                        padding: '4px 8px',
                                        borderRadius: 999,
                                    }}
                                >
                                    {bannerSlides.map((slide, idx) => (
                                        <Box
                                            key={slide.id}
                                            role="button"
                                            tabIndex={-1}
                                            aria-label={`Destaque ${idx + 1}`}
                                            onClick={() => setBannerSlideIdx(idx)}
                                            style={{
                                                width: idx === safeSlideIdx ? 16 : 6,
                                                height: 6,
                                                borderRadius: 999,
                                                backgroundColor:
                                                    idx === safeSlideIdx ? theme.primary : 'rgba(255,255,255,0.6)',
                                                cursor: 'pointer',
                                                transition: 'all 160ms ease',
                                            }}
                                        />
                                    ))}
                                </Group>
                            </>
                        )}
                    </Box>
                )}

                {/* 4. Horizontal Categories Strip (Borderless PNG / Clean Icons + Active Underline) */}
                {categoriesList.length > 1 && (
                    <Box className="catalog-scroll-row" mb="lg" pt={4}>
                        {categoriesList.map((cat) => {
                            const isActive = selectedCategory.toLowerCase() === cat.name.toLowerCase();
                            const iconOpt = getCategoryIconByKey(
                                cat.iconKey,
                                cat.name === 'Todos' ? 'layout-grid' : 'tag'
                            );
                            const IconComponent = iconOpt.icon;

                            return (
                                <UnstyledButton
                                    key={cat.name}
                                    className="catalog-category-btn"
                                    onClick={() => setSelectedCategory(cat.name)}
                                    style={{
                                        flex: '0 0 auto',
                                        minWidth: 74,
                                        maxWidth: 96,
                                        padding: '4px 6px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: 6,
                                        opacity: isActive ? 1 : 0.85,
                                    }}
                                >
                                    {cat.imageUrl ? (
                                        <Center style={{ width: 54, height: 54 }}>
                                            <img
                                                src={cat.imageUrl}
                                                alt={cat.name}
                                                style={{
                                                    width: 52,
                                                    height: 52,
                                                    objectFit: 'contain',
                                                    display: 'block',
                                                    filter: isActive ? 'drop-shadow(0 4px 8px rgba(0,0,0,0.16))' : 'none',
                                                }}
                                            />
                                        </Center>
                                    ) : (
                                        <Center style={{ width: 54, height: 54 }}>
                                            <IconComponent
                                                size={30}
                                                strokeWidth={isActive ? 2.2 : 1.75}
                                                color={isActive ? theme.accent : iconOpt.color}
                                            />
                                        </Center>
                                    )}
                                    <Text
                                        fz={12}
                                        fw={isActive ? 800 : 600}
                                        c={isActive ? theme.accent : theme.text}
                                        ta="center"
                                        lh={1.15}
                                        lineClamp={1}
                                    >
                                        {cat.name}
                                    </Text>
                                    <Box
                                        style={{
                                            width: isActive ? 26 : 0,
                                            height: 3,
                                            borderRadius: 999,
                                            backgroundColor: theme.accent,
                                            transition: 'width 160ms ease',
                                        }}
                                    />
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

            {/* Mercado Livre Style Product Detail Modal + Hover Zoom + Fullscreen Lightbox */}
            <CatalogProductDetailModal
                item={detailItem}
                onClose={() => setDetailItem(null)}
                theme={theme}
                storeName={catalog.storeName}
                logoUrl={logoUrl}
                whatsappPhone={whatsappPhone}
                isFavorite={detailItem ? favorites.includes(detailItem.id) : false}
                onToggleFavorite={toggleFavorite}
                isBestSeller={detailItem ? bestSellerSet.has(detailItem.id) : false}
                showBestSellerBadge={showBestSellerBadge}
                showWeightAndYield={showWeightAndYield}
                showProductQuestionButton={showProductQuestionButton}
                onAddToBag={addToBag}
                onOrderWhatsApp={handleOrderSingleItem}
                onAskQuestionWhatsApp={handleAskItemQuestion}
            />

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
