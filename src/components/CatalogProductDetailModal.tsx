import { useEffect, useRef, useState } from 'react';
import {
    ActionIcon,
    Badge,
    Box,
    Button,
    Center,
    Divider,
    Group,
    Image,
    Modal,
    Portal,
    Stack,
    Text,
    Title,
    UnstyledButton,
} from '@mantine/core';
import {
    CheckCircle2,
    ChefHat,
    ChevronLeft,
    ChevronRight,
    Flame,
    Heart,
    MessageCircle,
    MessageCircleQuestion,
    Minus,
    Package,
    Plus,
    ShoppingBag,
    Weight,
    X,
    ZoomIn,
} from 'lucide-react';
import type { PublicCatalogItem } from '../services/api';
import type { StorefrontTheme } from '../constants/storefrontThemes';
import { formatCurrency } from '../utils/format';

interface CatalogProductDetailModalProps {
    item: PublicCatalogItem | null;
    onClose: () => void;
    theme: StorefrontTheme;
    storeName: string;
    logoUrl?: string | null;
    whatsappPhone: string | null;
    isFavorite: boolean;
    onToggleFavorite: (itemId: number) => void;
    isBestSeller: boolean;
    showBestSellerBadge: boolean;
    showWeightAndYield: boolean;
    showProductQuestionButton?: boolean;
    onAddToBag: (item: PublicCatalogItem, qty: number) => void;
    onOrderWhatsApp: (item: PublicCatalogItem, qty: number) => void;
    onAskQuestionWhatsApp?: (item: PublicCatalogItem) => void;
}

function getGallery(item: PublicCatalogItem): string[] {
    if (item.imageUrls && item.imageUrls.length > 0) {
        return item.imageUrls.filter((u) => Boolean(u && u.trim()));
    }
    return item.imageUrl ? [item.imageUrl] : [];
}

function formatWeight(grams: number): string | null {
    if (!grams || grams <= 0) return null;
    if (grams >= 1000) {
        return `~${(grams / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg`;
    }
    return `~${Math.round(grams).toLocaleString('pt-BR')} g`;
}

export function CatalogProductDetailModal(props: CatalogProductDetailModalProps) {
    const [lightboxOpen, setLightboxOpen] = useState(false);

    return (
        <Modal
            opened={Boolean(props.item)}
            onClose={() => {
                if (lightboxOpen) {
                    setLightboxOpen(false);
                    return;
                }
                props.onClose();
            }}
            closeOnEscape={!lightboxOpen}
            centered
            size="min(1120px, 96vw)"
            radius={20}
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
                    backgroundColor: props.theme.cardBg,
                    color: props.theme.text,
                },
            }}
        >
            {props.item && (
                <CatalogProductDetailContent
                    key={props.item.id}
                    {...props}
                    item={props.item}
                    lightboxOpen={lightboxOpen}
                    setLightboxOpen={setLightboxOpen}
                />
            )}
        </Modal>
    );
}

function CatalogProductDetailContent({
    item,
    onClose,
    theme,
    storeName,
    logoUrl,
    whatsappPhone,
    isFavorite,
    onToggleFavorite,
    isBestSeller,
    showBestSellerBadge,
    showWeightAndYield,
    showProductQuestionButton,
    onAddToBag,
    onOrderWhatsApp,
    onAskQuestionWhatsApp,
    lightboxOpen,
    setLightboxOpen,
}: Omit<CatalogProductDetailModalProps, 'item'> & {
    item: PublicCatalogItem;
    lightboxOpen: boolean;
    setLightboxOpen: (open: boolean) => void;
}) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [qty, setQty] = useState(1);

    // Hover zoom state (desktop)
    const [zoomState, setZoomState] = useState<{
        active: boolean;
        percentX: number;
        percentY: number;
        cursorX: number;
        cursorY: number;
    }>({ active: false, percentX: 50, percentY: 50, cursorX: 0, cursorY: 0 });

    const stageRef = useRef<HTMLDivElement | null>(null);
    const imgRef = useRef<HTMLImageElement | null>(null);
    const touchStartX = useRef<number | null>(null);
    const lightboxTouchStartX = useRef<number | null>(null);

    const gallery = getGallery(item);
    const safeIndex = gallery.length > 0 ? Math.min(activeIndex, gallery.length - 1) : 0;
    const activeUrl = gallery[safeIndex];
    const weightLabel = formatWeight(item.finalWeight);

    // Lightbox keyboard navigation (capture Esc before modal)
    useEffect(() => {
        if (!lightboxOpen) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                e.preventDefault();
                setLightboxOpen(false);
            } else if (e.key === 'ArrowRight' && gallery.length > 1) {
                e.preventDefault();
                setActiveIndex((prev) => (prev + 1) % gallery.length);
            } else if (e.key === 'ArrowLeft' && gallery.length > 1) {
                e.preventDefault();
                setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
            }
        };

        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [lightboxOpen, gallery.length, setLightboxOpen]);

    const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!activeUrl || !imgRef.current || !stageRef.current) return;
        const imgRect = imgRef.current.getBoundingClientRect();
        const stageRect = stageRef.current.getBoundingClientRect();

        const isInsideImg =
            e.clientX >= imgRect.left &&
            e.clientX <= imgRect.right &&
            e.clientY >= imgRect.top &&
            e.clientY <= imgRect.bottom;

        if (!isInsideImg || imgRect.width === 0 || imgRect.height === 0) {
            if (zoomState.active) {
                setZoomState((prev) => ({ ...prev, active: false }));
            }
            return;
        }

        const percentX = Math.max(0, Math.min(100, ((e.clientX - imgRect.left) / imgRect.width) * 100));
        const percentY = Math.max(0, Math.min(100, ((e.clientY - imgRect.top) / imgRect.height) * 100));

        setZoomState({
            active: true,
            percentX,
            percentY,
            cursorX: e.clientX - stageRect.left,
            cursorY: e.clientY - stageRect.top,
        });
    };

    return (
        <>
            <Box className="ml-detail-grid" style={{ position: 'relative' }}>
                        {/* Zone 1: Vertical Thumbnail Rail (desktop) + Main Uncropped Image Stage with Hover Zoom */}
                        <Box
                            p={{ base: 'sm', sm: 'md' }}
                            style={{
                                backgroundColor: theme.isDark ? '#141416' : '#FAF8F4',
                                borderRight: `1px solid ${theme.cardBorder}`,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 10,
                            }}
                        >
                            <Group align="flex-start" wrap="nowrap" gap="sm" style={{ flex: 1 }}>
                                {/* Desktop vertical thumbnail rail (like Mercado Livre print 2) */}
                                {gallery.length > 1 && (
                                    <Stack gap={8} visibleFrom="sm" style={{ flexShrink: 0, maxHeight: 430, overflowY: 'auto' }}>
                                        {gallery.map((url, idx) => (
                                            <UnstyledButton
                                                key={`${url}-${idx}`}
                                                onMouseEnter={() => setActiveIndex(idx)}
                                                onClick={() => setActiveIndex(idx)}
                                                style={{
                                                    width: 54,
                                                    height: 54,
                                                    borderRadius: 10,
                                                    overflow: 'hidden',
                                                    border:
                                                        idx === safeIndex
                                                            ? `2px solid ${theme.accentBorder}`
                                                            : `1px solid ${theme.cardBorder}`,
                                                    backgroundColor: theme.cardBg,
                                                    opacity: idx === safeIndex ? 1 : 0.72,
                                                    transition: 'all 140ms ease',
                                                }}
                                            >
                                                <Image src={url} alt={`Miniatura ${idx + 1}`} w={54} h={54} fit="cover" />
                                            </UnstyledButton>
                                        ))}
                                    </Stack>
                                )}

                                {/* Main Uncropped Image Stage */}
                                <Box
                                    ref={stageRef}
                                    h={{ base: 290, sm: 380, md: 440 }}
                                    style={{
                                        position: 'relative',
                                        flex: 1,
                                        borderRadius: 16,
                                        overflow: 'hidden',
                                        backgroundColor: theme.cardBg,
                                        border: `1px solid ${theme.cardBorder}`,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: activeUrl ? 'zoom-in' : 'default',
                                    }}
                                    onMouseMove={handleStageMouseMove}
                                    onMouseLeave={() => setZoomState((prev) => ({ ...prev, active: false }))}
                                    onClick={() => {
                                        if (activeUrl) setLightboxOpen(true);
                                    }}
                                    onTouchStart={(e) => {
                                        touchStartX.current = e.touches[0]?.clientX ?? null;
                                    }}
                                    onTouchEnd={(e) => {
                                        if (touchStartX.current === null || gallery.length <= 1) return;
                                        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                                        const diff = endX - touchStartX.current;
                                        touchStartX.current = null;
                                        if (Math.abs(diff) > 40) {
                                            setActiveIndex((prev) =>
                                                diff < 0
                                                    ? (prev + 1) % gallery.length
                                                    : (prev - 1 + gallery.length) % gallery.length
                                            );
                                        }
                                    }}
                                >
                                    {activeUrl ? (
                                        <>
                                            <Box
                                                style={{
                                                    position: 'absolute',
                                                    inset: -20,
                                                    backgroundImage: `url(${activeUrl})`,
                                                    backgroundSize: 'cover',
                                                    backgroundPosition: 'center',
                                                    filter: 'blur(22px)',
                                                    opacity: theme.isDark ? 0.16 : 0.18,
                                                    transform: 'scale(1.1)',
                                                }}
                                            />
                                            <img
                                                ref={imgRef}
                                                src={activeUrl}
                                                alt={item.name}
                                                style={{
                                                    position: 'relative',
                                                    zIndex: 1,
                                                    maxWidth: '100%',
                                                    maxHeight: '100%',
                                                    width: 'auto',
                                                    height: 'auto',
                                                    objectFit: 'contain',
                                                    padding: 12,
                                                }}
                                            />

                                            {/* Desktop Hover Lens Indicator */}
                                            {zoomState.active && (
                                                <Box
                                                    visibleFrom="md"
                                                    style={{
                                                        position: 'absolute',
                                                        left: zoomState.cursorX,
                                                        top: zoomState.cursorY,
                                                        width: 112,
                                                        height: 112,
                                                        transform: 'translate(-50%, -50%)',
                                                        border: `2px solid ${theme.accent}`,
                                                        backgroundColor: 'rgba(255, 255, 255, 0.24)',
                                                        backdropFilter: 'brightness(1.06)',
                                                        borderRadius: 8,
                                                        pointerEvents: 'none',
                                                        zIndex: 3,
                                                    }}
                                                />
                                            )}

                                            {/* Subtle click-to-expand hint */}
                                            <Badge
                                                size="xs"
                                                radius="xl"
                                                leftSection={<ZoomIn size={11} />}
                                                style={{
                                                    position: 'absolute',
                                                    bottom: 10,
                                                    left: 10,
                                                    zIndex: 4,
                                                    backgroundColor: 'rgba(20, 20, 22, 0.72)',
                                                    color: '#FFFFFF',
                                                    pointerEvents: 'none',
                                                }}
                                            >
                                                Clique na foto para ampliar
                                            </Badge>
                                        </>
                                    ) : (
                                        <Center h="100%">
                                            <ChefHat size={56} color={theme.muted} strokeWidth={1.4} />
                                        </Center>
                                    )}

                                    {gallery.length > 1 && (
                                        <>
                                            <ActionIcon
                                                radius="xl"
                                                size="md"
                                                variant="filled"
                                                aria-label="Foto anterior"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
                                                }}
                                                style={{
                                                    position: 'absolute',
                                                    top: '50%',
                                                    left: 10,
                                                    zIndex: 5,
                                                    transform: 'translateY(-50%)',
                                                    backgroundColor: 'rgba(255,255,255,0.92)',
                                                    color: '#1C1917',
                                                    boxShadow: '0 2px 10px rgba(0,0,0,0.16)',
                                                }}
                                            >
                                                <ChevronLeft size={17} />
                                            </ActionIcon>
                                            <ActionIcon
                                                radius="xl"
                                                size="md"
                                                variant="filled"
                                                aria-label="Próxima foto"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setActiveIndex((prev) => (prev + 1) % gallery.length);
                                                }}
                                                style={{
                                                    position: 'absolute',
                                                    top: '50%',
                                                    right: 10,
                                                    zIndex: 5,
                                                    transform: 'translateY(-50%)',
                                                    backgroundColor: 'rgba(255,255,255,0.92)',
                                                    color: '#1C1917',
                                                    boxShadow: '0 2px 10px rgba(0,0,0,0.16)',
                                                }}
                                            >
                                                <ChevronRight size={17} />
                                            </ActionIcon>
                                            <Badge
                                                size="xs"
                                                radius="xl"
                                                style={{
                                                    position: 'absolute',
                                                    bottom: 10,
                                                    right: 10,
                                                    zIndex: 5,
                                                    backgroundColor: 'rgba(20, 20, 22, 0.78)',
                                                    color: '#FFFFFF',
                                                    pointerEvents: 'none',
                                                }}
                                            >
                                                {safeIndex + 1} / {gallery.length}
                                            </Badge>
                                        </>
                                    )}
                                </Box>
                            </Group>

                            {/* Mobile horizontal thumbnail strip */}
                            {gallery.length > 1 && (
                                <Group gap={8} hiddenFrom="sm" wrap="nowrap" style={{ overflowX: 'auto' }}>
                                    {gallery.map((url, idx) => (
                                        <UnstyledButton
                                            key={`${url}-mob-${idx}`}
                                            onClick={() => setActiveIndex(idx)}
                                            style={{
                                                borderRadius: 10,
                                                overflow: 'hidden',
                                                border:
                                                    idx === safeIndex
                                                        ? `2px solid ${theme.accentBorder}`
                                                        : `1px solid ${theme.cardBorder}`,
                                                flexShrink: 0,
                                                opacity: idx === safeIndex ? 1 : 0.7,
                                            }}
                                        >
                                            <Image src={url} alt={`Miniatura ${idx + 1}`} w={52} h={52} fit="cover" />
                                        </UnstyledButton>
                                    ))}
                                </Group>
                            )}
                        </Box>

                        {/* Zone 2: Middle Info Column (+ Floating ML Hover Zoom Preview Panel on Desktop) */}
                        <Box p={{ base: 'md', md: 'lg' }} style={{ position: 'relative' }}>
                            {/* Desktop ML-style magnified zoom preview panel */}
                            {zoomState.active && activeUrl && (
                                <Box
                                    visibleFrom="md"
                                    style={{
                                        position: 'absolute',
                                        top: 12,
                                        left: 12,
                                        right: 12,
                                        bottom: 12,
                                        zIndex: 15,
                                        borderRadius: 16,
                                        border: `1px solid ${theme.cardBorder}`,
                                        boxShadow: '0 20px 44px rgba(0, 0, 0, 0.24)',
                                        backgroundColor: theme.cardBg,
                                        backgroundImage: `url(${activeUrl})`,
                                        backgroundRepeat: 'no-repeat',
                                        backgroundSize: '235%',
                                        backgroundPosition: `${zoomState.percentX}% ${zoomState.percentY}%`,
                                        pointerEvents: 'none',
                                    }}
                                />
                            )}

                            <Stack gap="sm">
                                <Group justify="space-between" align="center" wrap="nowrap" pr={28}>
                                    <Group gap={6} wrap="wrap">
                                        {showBestSellerBadge && isBestSeller && (
                                            <Badge
                                                size="sm"
                                                radius="sm"
                                                leftSection={<Flame size={12} />}
                                                style={{
                                                    backgroundColor: theme.accent,
                                                    color: '#FFFFFF',
                                                    fontWeight: 800,
                                                }}
                                            >
                                                MAIS PEDIDO
                                            </Badge>
                                        )}
                                        {item.category && (
                                            <Badge
                                                radius="xl"
                                                size="sm"
                                                style={{ backgroundColor: theme.accentSoft, color: theme.accent }}
                                            >
                                                {item.category}
                                            </Badge>
                                        )}
                                    </Group>

                                    <ActionIcon
                                        variant="light"
                                        radius="xl"
                                        size="md"
                                        color={isFavorite ? 'red' : 'gray'}
                                        aria-label={isFavorite ? 'Remover dos favoritos' : 'Favoritar'}
                                        onClick={() => onToggleFavorite(item.id)}
                                    >
                                        <Heart size={16} fill={isFavorite ? '#EF4444' : 'none'} />
                                    </ActionIcon>
                                </Group>

                                <Title order={2} fz={{ base: 20, md: 24 }} fw={800} c={theme.text} lh={1.22}>
                                    {item.name}
                                </Title>

                                <Box>
                                    <Text fz={{ base: 28, md: 32 }} fw={900} c={theme.priceColor} lh={1.1}>
                                        {formatCurrency(item.finalPrice)}
                                        {item.yield > 1 && (
                                            <Text span size="xs" fw={500} c={theme.muted}> / unid.</Text>
                                        )}
                                    </Text>
                                    {showWeightAndYield && (weightLabel || item.yield > 1) && (
                                        <Group gap="xs" mt={6} wrap="wrap">
                                            {weightLabel && (
                                                <Badge
                                                    variant="light"
                                                    color="gray"
                                                    radius="xl"
                                                    size="sm"
                                                    leftSection={<Weight size={11} />}
                                                >
                                                    Peso aprox.: {weightLabel}
                                                </Badge>
                                            )}
                                            {item.yield > 1 && (
                                                <Badge
                                                    variant="light"
                                                    color="gray"
                                                    radius="xl"
                                                    size="sm"
                                                    leftSection={<Package size={11} />}
                                                >
                                                    Rendimento: {item.yield} porções
                                                </Badge>
                                            )}
                                        </Group>
                                    )}
                                </Box>

                                <Divider color={theme.cardBorder} />

                                <Box>
                                    <Text size="sm" fw={700} c={theme.text} mb={6}>
                                        O que você precisa saber sobre este produto
                                    </Text>
                                    {item.description ? (
                                        <Text size="sm" c={theme.muted} lh={1.65} style={{ whiteSpace: 'pre-line' }}>
                                            {item.description}
                                        </Text>
                                    ) : (
                                        <Text size="sm" c={theme.muted} fs="italic">
                                            Preparado artesanalmente com ingredientes selecionados.
                                        </Text>
                                    )}
                                </Box>
                            </Stack>
                        </Box>

                        {/* Zone 3: Purchase Action Card (Mercado Livre right column) */}
                        <Box p={{ base: 'md', md: 'lg' }} pt={{ base: 0, md: 'lg' }}>
                            <Box
                                p="md"
                                style={{
                                    borderRadius: 16,
                                    border: `1px solid ${theme.cardBorder}`,
                                    backgroundColor: theme.isDark ? '#18181B' : '#FFFFFF',
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: 16,
                                }}
                            >
                                <Stack gap="sm">
                                    <Group gap={6} wrap="nowrap">
                                        <CheckCircle2 size={16} color="#059669" />
                                        <Text size="xs" fw={700} c="#059669">
                                            Preparado artesanalmente sob encomenda
                                        </Text>
                                    </Group>

                                    <Divider color={theme.cardBorder} />

                                    <Box>
                                        <Text size="xs" fw={600} c={theme.muted} mb={6}>
                                            Quantidade
                                        </Text>
                                        <Group
                                            justify="space-between"
                                            px={10}
                                            py={6}
                                            style={{
                                                borderRadius: 12,
                                                backgroundColor: theme.accentSoft,
                                                border: `1px solid ${theme.cardBorder}`,
                                            }}
                                        >
                                            <ActionIcon
                                                size="sm"
                                                radius="xl"
                                                variant="subtle"
                                                c={theme.text}
                                                aria-label="Diminuir quantidade"
                                                onClick={() => setQty((q) => Math.max(1, q - 1))}
                                            >
                                                <Minus size={14} />
                                            </ActionIcon>
                                            <Text fw={800} size="sm" c={theme.text}>
                                                {qty} {qty === 1 ? 'unidade' : 'unidades'}
                                            </Text>
                                            <ActionIcon
                                                size="sm"
                                                radius="xl"
                                                variant="subtle"
                                                c={theme.text}
                                                aria-label="Aumentar quantidade"
                                                onClick={() => setQty((q) => q + 1)}
                                            >
                                                <Plus size={14} />
                                            </ActionIcon>
                                        </Group>
                                    </Box>

                                    <Group justify="space-between" align="baseline">
                                        <Text size="xs" c={theme.muted}>Subtotal</Text>
                                        <Text fz={20} fw={900} c={theme.priceColor}>
                                            {formatCurrency(item.finalPrice * qty)}
                                        </Text>
                                    </Group>

                                    <Stack gap={8} mt={4}>
                                        {whatsappPhone && (
                                            <Button
                                                fullWidth
                                                radius="xl"
                                                size="md"
                                                color="emerald"
                                                leftSection={<MessageCircle size={17} />}
                                                onClick={() => onOrderWhatsApp(item, qty)}
                                            >
                                                Pedir no WhatsApp
                                            </Button>
                                        )}

                                        <Button
                                            fullWidth
                                            radius="xl"
                                            size="md"
                                            style={{
                                                backgroundColor: theme.primary,
                                                color: theme.primaryText,
                                                fontWeight: 800,
                                            }}
                                            leftSection={<ShoppingBag size={17} />}
                                            onClick={() => {
                                                onAddToBag(item, qty);
                                                onClose();
                                            }}
                                        >
                                            Adicionar à sacola
                                        </Button>

                                        {whatsappPhone && showProductQuestionButton && onAskQuestionWhatsApp && (
                                            <Button
                                                fullWidth
                                                radius="xl"
                                                size="sm"
                                                variant="light"
                                                color="emerald"
                                                leftSection={<MessageCircleQuestion size={16} />}
                                                onClick={() => onAskQuestionWhatsApp(item)}
                                            >
                                                Tirar dúvida no WhatsApp
                                            </Button>
                                        )}
                                    </Stack>
                                </Stack>

                                <Group
                                    gap="xs"
                                    p="xs"
                                    wrap="nowrap"
                                    style={{
                                        borderRadius: 12,
                                        backgroundColor: theme.pageBg,
                                        border: `1px solid ${theme.cardBorder}`,
                                    }}
                                >
                                    {logoUrl ? (
                                        <Image src={logoUrl} alt={storeName} w={34} h={34} radius="xl" fit="cover" />
                                    ) : (
                                        <Center
                                            style={{
                                                width: 34,
                                                height: 34,
                                                borderRadius: '50%',
                                                backgroundColor: theme.accentSoft,
                                                color: theme.accent,
                                                flexShrink: 0,
                                            }}
                                        >
                                            <ChefHat size={17} />
                                        </Center>
                                    )}
                                    <Box style={{ minWidth: 0 }}>
                                        <Text fz={11} c={theme.muted} lh={1.1}>Vendido por</Text>
                                        <Text size="xs" fw={700} c={theme.text} truncate>
                                            {storeName}
                                        </Text>
                                    </Box>
                                </Group>
                            </Box>
                        </Box>
                    </Box>

            {/* Fullscreen Dark Lightbox Focused Only on Images (print 3 reference) */}
            {lightboxOpen && activeUrl && (
                <Portal>
                    <Box
                        onClick={() => setLightboxOpen(false)}
                        onTouchStart={(e) => {
                            lightboxTouchStartX.current = e.touches[0]?.clientX ?? null;
                        }}
                        onTouchEnd={(e) => {
                            if (lightboxTouchStartX.current === null || gallery.length <= 1) return;
                            const endX = e.changedTouches[0]?.clientX ?? lightboxTouchStartX.current;
                            const diff = endX - lightboxTouchStartX.current;
                            lightboxTouchStartX.current = null;
                            if (Math.abs(diff) > 40) {
                                setActiveIndex((prev) =>
                                    diff < 0
                                        ? (prev + 1) % gallery.length
                                        : (prev - 1 + gallery.length) % gallery.length
                                );
                            }
                        }}
                        style={{
                            position: 'fixed',
                            inset: 0,
                            zIndex: 500,
                            backgroundColor: 'rgba(12, 12, 15, 0.92)',
                            backdropFilter: 'blur(4px)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 16,
                        }}
                    >
                        <ActionIcon
                            size={42}
                            radius="xl"
                            variant="filled"
                            aria-label="Fechar visualização"
                            onClick={(e) => {
                                e.stopPropagation();
                                setLightboxOpen(false);
                            }}
                            style={{
                                position: 'fixed',
                                top: 18,
                                right: 18,
                                zIndex: 510,
                                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                                color: '#FFFFFF',
                            }}
                        >
                            <X size={20} />
                        </ActionIcon>

                        {gallery.length > 1 && (
                            <Badge
                                size="md"
                                radius="xl"
                                style={{
                                    position: 'fixed',
                                    top: 22,
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    zIndex: 510,
                                    backgroundColor: 'rgba(255, 255, 255, 0.16)',
                                    color: '#FFFFFF',
                                }}
                            >
                                {safeIndex + 1} / {gallery.length}
                            </Badge>
                        )}

                        {gallery.length > 1 && (
                            <ActionIcon
                                size={48}
                                radius="xl"
                                variant="filled"
                                aria-label="Foto anterior"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
                                }}
                                style={{
                                    position: 'fixed',
                                    top: '50%',
                                    left: 16,
                                    transform: 'translateY(-50%)',
                                    zIndex: 510,
                                    backgroundColor: 'rgba(255, 255, 255, 0.16)',
                                    color: '#FFFFFF',
                                }}
                            >
                                <ChevronLeft size={26} />
                            </ActionIcon>
                        )}

                        <Box
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                maxWidth: '88vw',
                                maxHeight: '86dvh',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: '#FFFFFF',
                                borderRadius: 12,
                                padding: 8,
                                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
                            }}
                        >
                            <img
                                src={activeUrl}
                                alt={item.name}
                                style={{
                                    maxWidth: '84vw',
                                    maxHeight: '82dvh',
                                    width: 'auto',
                                    height: 'auto',
                                    objectFit: 'contain',
                                    display: 'block',
                                }}
                            />
                        </Box>

                        {gallery.length > 1 && (
                            <ActionIcon
                                size={48}
                                radius="xl"
                                variant="filled"
                                aria-label="Próxima foto"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveIndex((prev) => (prev + 1) % gallery.length);
                                }}
                                style={{
                                    position: 'fixed',
                                    top: '50%',
                                    right: 16,
                                    transform: 'translateY(-50%)',
                                    zIndex: 510,
                                    backgroundColor: 'rgba(255, 255, 255, 0.16)',
                                    color: '#FFFFFF',
                                }}
                            >
                                <ChevronRight size={26} />
                            </ActionIcon>
                        )}
                    </Box>
                </Portal>
            )}
        </>
    );
}
