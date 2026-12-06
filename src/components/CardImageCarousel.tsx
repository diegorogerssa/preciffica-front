import { useRef, useState, type ReactNode } from 'react';
import { ActionIcon, Box, Center, Group, Image } from '@mantine/core';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CardImageCarouselProps {
    images: string[];
    alt: string;
    height: number;
    bgColor?: string;
    fallbackIcon?: ReactNode;
    topLeftSlot?: ReactNode;
    topRightSlot?: ReactNode;
    bottomLeftSlot?: ReactNode;
    fit?: 'cover' | 'contain';
}

export function CardImageCarousel({
    images,
    alt,
    height,
    bgColor = '#F8FAFC',
    fallbackIcon,
    topLeftSlot,
    topRightSlot,
    bottomLeftSlot,
    fit = 'cover',
}: CardImageCarouselProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const touchStartX = useRef<number | null>(null);
    const swipedRecently = useRef(false);

    const safeImages = images.filter((url) => Boolean(url && url.trim()));
    const safeIndex = safeImages.length > 0 ? Math.min(activeIndex, safeImages.length - 1) : 0;
    const currentUrl = safeImages[safeIndex];
    const hasMultiple = safeImages.length > 1;

    const goPrev = (e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        if (!hasMultiple) return;
        setActiveIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
    };

    const goNext = (e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        if (!hasMultiple) return;
        setActiveIndex((prev) => (prev + 1) % safeImages.length);
    };

    return (
        <Box
            style={{
                position: 'relative',
                height,
                overflow: 'hidden',
                background: bgColor,
                userSelect: 'none',
            }}
            onClick={(e) => {
                if (swipedRecently.current) {
                    e.stopPropagation();
                    swipedRecently.current = false;
                }
            }}
            onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
                swipedRecently.current = false;
            }}
            onTouchEnd={(e) => {
                if (touchStartX.current === null || !hasMultiple) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                const diff = endX - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(diff) > 32) {
                    e.stopPropagation();
                    swipedRecently.current = true;
                    window.setTimeout(() => {
                        swipedRecently.current = false;
                    }, 280);
                    if (diff < 0) {
                        setActiveIndex((prev) => (prev + 1) % safeImages.length);
                    } else {
                        setActiveIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
                    }
                }
            }}
        >
            {currentUrl ? (
                <Image
                    src={currentUrl}
                    alt={alt}
                    h={height}
                    w="100%"
                    fit={fit}
                    className="catalog-card-img"
                />
            ) : (
                <Center h="100%">{fallbackIcon}</Center>
            )}

            {topLeftSlot && (
                <Box style={{ position: 'absolute', top: 9, left: 9, zIndex: 4 }}>
                    {topLeftSlot}
                </Box>
            )}

            {topRightSlot && (
                <Box style={{ position: 'absolute', top: 9, right: 9, zIndex: 4 }}>
                    {topRightSlot}
                </Box>
            )}

            {bottomLeftSlot && (
                <Box style={{ position: 'absolute', bottom: hasMultiple ? 22 : 9, left: 9, zIndex: 4 }}>
                    {bottomLeftSlot}
                </Box>
            )}

            {hasMultiple && (
                <>
                    <ActionIcon
                        radius="xl"
                        size={28}
                        variant="filled"
                        aria-label="Foto anterior"
                        className="ml-card-nav-btn"
                        onClick={goPrev}
                        style={{
                            position: 'absolute',
                            top: '50%',
                            left: 6,
                            zIndex: 5,
                            transform: 'translateY(-50%)',
                            backgroundColor: 'rgba(255, 255, 255, 0.94)',
                            color: '#1E293B',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.18)',
                        }}
                    >
                        <ChevronLeft size={16} />
                    </ActionIcon>

                    <ActionIcon
                        radius="xl"
                        size={28}
                        variant="filled"
                        aria-label="Próxima foto"
                        className="ml-card-nav-btn"
                        onClick={goNext}
                        style={{
                            position: 'absolute',
                            top: '50%',
                            right: 6,
                            zIndex: 5,
                            transform: 'translateY(-50%)',
                            backgroundColor: 'rgba(255, 255, 255, 0.94)',
                            color: '#1E293B',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.18)',
                        }}
                    >
                        <ChevronRight size={16} />
                    </ActionIcon>

                    <Group
                        gap={4}
                        wrap="nowrap"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            position: 'absolute',
                            bottom: 7,
                            left: '50%',
                            transform: 'translateX(-50%)',
                            zIndex: 5,
                            backgroundColor: 'rgba(15, 23, 42, 0.45)',
                            backdropFilter: 'blur(4px)',
                            padding: '3px 6px',
                            borderRadius: 999,
                        }}
                    >
                        {safeImages.map((_, idx) => (
                            <Box
                                key={idx}
                                role="button"
                                tabIndex={-1}
                                aria-label={`Ver foto ${idx + 1}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveIndex(idx);
                                }}
                                style={{
                                    width: idx === safeIndex ? 14 : 6,
                                    height: 6,
                                    borderRadius: 999,
                                    backgroundColor:
                                        idx === safeIndex ? '#FFFFFF' : 'rgba(255, 255, 255, 0.55)',
                                    transition: 'all 160ms ease',
                                    cursor: 'pointer',
                                }}
                            />
                        ))}
                    </Group>
                </>
            )}
        </Box>
    );
}
