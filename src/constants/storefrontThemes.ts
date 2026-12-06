import type { StoreCustomColors } from '../services/api';

export type StorefrontThemeId =
    | 'sweet-gold'
    | 'berry-rose'
    | 'chocolate-caramel'
    | 'emerald-artisan'
    | 'lavender-dream'
    | 'classic-noir'
    | 'custom';

export const DEFAULT_CUSTOM_COLORS: StoreCustomColors = {
    pageBg: '#FCF9F0',
    cardBg: '#FFFFFF',
    primary: '#FACC15',
    accent: '#EA580C',
    text: '#1C1917',
};

export interface StorefrontTheme {
    id: StorefrontThemeId;
    name: string;
    description: string;
    isDark: boolean;
    pageBg: string;
    cardBg: string;
    cardBorder: string;
    heroBg: string;
    heroBorder: string;
    primary: string;
    primaryText: string;
    accent: string;
    accentSoft: string;
    accentBorder: string;
    priceColor: string;
    text: string;
    muted: string;
    promoBg: string;
    promoTextColor: string;
    promoBadgeBg: string;
    promoBadgeText: string;
    scrimColor: string;
}

export const STOREFRONT_THEMES: StorefrontTheme[] = [
    {
        id: 'sweet-gold',
        name: 'Creme & Dourado',
        description: 'Caloroso e artesanal (padrão)',
        isDark: false,
        pageBg: '#FCF9F0',
        cardBg: '#FFFFFF',
        cardBorder: '#EFEAE0',
        heroBg: 'linear-gradient(135deg, #FBF6E8 0%, #F4E9CE 100%)',
        heroBorder: '#EDE0C2',
        primary: '#FACC15',
        primaryText: '#1C1917',
        accent: '#EA580C',
        accentSoft: '#FEF9C3',
        accentBorder: '#CA8A04',
        priceColor: '#1C1917',
        text: '#1C1917',
        muted: '#78716C',
        promoBg: 'linear-gradient(135deg, #FACC15 0%, #FDE047 100%)',
        promoTextColor: '#1C1917',
        promoBadgeBg: '#EA580C',
        promoBadgeText: '#FFFFFF',
        scrimColor: '251, 246, 232',
    },
    {
        id: 'berry-rose',
        name: 'Rosa Confeitaria',
        description: 'Delicado, doce e feminino',
        isDark: false,
        pageBg: '#FDF6F8',
        cardBg: '#FFFFFF',
        cardBorder: '#F5E1E8',
        heroBg: 'linear-gradient(135deg, #FFF1F5 0%, #FCE7F3 100%)',
        heroBorder: '#FBCFE8',
        primary: '#EC4899',
        primaryText: '#FFFFFF',
        accent: '#BE185D',
        accentSoft: '#FCE7F3',
        accentBorder: '#DB2777',
        priceColor: '#9D174D',
        text: '#1F1721',
        muted: '#7E6572',
        promoBg: 'linear-gradient(135deg, #F472B6 0%, #EC4899 100%)',
        promoTextColor: '#FFFFFF',
        promoBadgeBg: '#831843',
        promoBadgeText: '#FFFFFF',
        scrimColor: '255, 241, 245',
    },
    {
        id: 'chocolate-caramel',
        name: 'Chocolate & Caramelo',
        description: 'Rico para chocolates e tortas',
        isDark: false,
        pageBg: '#FAF5F0',
        cardBg: '#FFFFFF',
        cardBorder: '#EADFD5',
        heroBg: 'linear-gradient(135deg, #F6ECE3 0%, #EAD8C8 100%)',
        heroBorder: '#DEC4AE',
        primary: '#D97706',
        primaryText: '#FFFFFF',
        accent: '#78350F',
        accentSoft: '#FEF3C7',
        accentBorder: '#B45309',
        priceColor: '#451A03',
        text: '#231712',
        muted: '#786258',
        promoBg: 'linear-gradient(135deg, #78350F 0%, #92400E 100%)',
        promoTextColor: '#FFFFFF',
        promoBadgeBg: '#F59E0B',
        promoBadgeText: '#1C1917',
        scrimColor: '246, 236, 227',
    },
    {
        id: 'emerald-artisan',
        name: 'Esmeralda Artesanal',
        description: 'Fresco e natural (identidade Preciffica)',
        isDark: false,
        pageBg: '#F4FAF7',
        cardBg: '#FFFFFF',
        cardBorder: '#DCEEE4',
        heroBg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
        heroBorder: '#A7F3D0',
        primary: '#059669',
        primaryText: '#FFFFFF',
        accent: '#047857',
        accentSoft: '#D1FAE5',
        accentBorder: '#059669',
        priceColor: '#065F46',
        text: '#111827',
        muted: '#5F716A',
        promoBg: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
        promoTextColor: '#FFFFFF',
        promoBadgeBg: '#064E3B',
        promoBadgeText: '#FFFFFF',
        scrimColor: '236, 253, 245',
    },
    {
        id: 'lavender-dream',
        name: 'Lavanda & Baunilha',
        description: 'Moderno, leve e sofisticado',
        isDark: false,
        pageBg: '#F9F7FD',
        cardBg: '#FFFFFF',
        cardBorder: '#EAE3F8',
        heroBg: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)',
        heroBorder: '#DDD6FE',
        primary: '#7C3AED',
        primaryText: '#FFFFFF',
        accent: '#6D28D9',
        accentSoft: '#EDE9FE',
        accentBorder: '#7C3AED',
        priceColor: '#4C1D95',
        text: '#1E1B2E',
        muted: '#6D6880',
        promoBg: 'linear-gradient(135deg, #7C3AED 0%, #8B5CF6 100%)',
        promoTextColor: '#FFFFFF',
        promoBadgeBg: '#3B0764',
        promoBadgeText: '#FFFFFF',
        scrimColor: '245, 243, 255',
    },
    {
        id: 'classic-noir',
        name: 'Clássico Escuro',
        description: 'Noturno premium com dourado',
        isDark: true,
        pageBg: '#141416',
        cardBg: '#1F1F23',
        cardBorder: '#2E2E35',
        heroBg: 'linear-gradient(135deg, #1E1E24 0%, #2A2520 100%)',
        heroBorder: '#3F3A32',
        primary: '#F59E0B',
        primaryText: '#141416',
        accent: '#FBBF24',
        accentSoft: '#2E2617',
        accentBorder: '#F59E0B',
        priceColor: '#FBBF24',
        text: '#F9FAFB',
        muted: '#A1A1AA',
        promoBg: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
        promoTextColor: '#141416',
        promoBadgeBg: '#141416',
        promoBadgeText: '#FBBF24',
        scrimColor: '30, 30, 36',
    },
];

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

function sanitizeHex(value: string | undefined | null, fallback: string): string {
    if (!value) return fallback;
    const trimmed = value.trim();
    return HEX_RE.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

function hexToRgb(hex: string): [number, number, number] {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
    return (
        '#' +
        [clamp(r), clamp(g), clamp(b)]
            .map((v) => v.toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase()
    );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
    const [r1, g1, b1] = hexToRgb(hexA);
    const [r2, g2, b2] = hexToRgb(hexB);
    const w = Math.max(0, Math.min(1, weightB));
    return rgbToHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

function getRelativeLuminance(hex: string): number {
    const [r, g, b] = hexToRgb(hex).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastingTextColor(bgHex: string): string {
    return getRelativeLuminance(bgHex) > 0.42 ? '#1C1917' : '#FFFFFF';
}

export function buildCustomStorefrontTheme(colors?: StoreCustomColors | null): StorefrontTheme {
    const pageBg = sanitizeHex(colors?.pageBg, DEFAULT_CUSTOM_COLORS.pageBg);
    const cardBg = sanitizeHex(colors?.cardBg, DEFAULT_CUSTOM_COLORS.cardBg);
    const primary = sanitizeHex(colors?.primary, DEFAULT_CUSTOM_COLORS.primary);
    const accent = sanitizeHex(colors?.accent, DEFAULT_CUSTOM_COLORS.accent);
    const text = sanitizeHex(colors?.text, DEFAULT_CUSTOM_COLORS.text);

    const isDark = getRelativeLuminance(pageBg) < 0.28;
    const cardBorder = mixHex(cardBg, text, isDark ? 0.16 : 0.1);
    const heroStart = mixHex(pageBg, primary, isDark ? 0.12 : 0.08);
    const heroEnd = mixHex(pageBg, accent, isDark ? 0.18 : 0.14);
    const heroBorder = mixHex(pageBg, accent, isDark ? 0.28 : 0.2);
    const primaryText = getContrastingTextColor(primary);
    const accentSoft = mixHex(cardBg, primary, isDark ? 0.18 : 0.14);
    const muted = mixHex(text, cardBg, 0.42);
    const promoEnd = mixHex(primary, accent, 0.25);
    const promoBadgeBg = accent;
    const promoBadgeText = getContrastingTextColor(promoBadgeBg);
    const [sr, sg, sb] = hexToRgb(heroStart);

    return {
        id: 'custom',
        name: 'Personalizada',
        description: 'Cores escolhidas livremente por você',
        isDark,
        pageBg,
        cardBg,
        cardBorder,
        heroBg: `linear-gradient(135deg, ${heroStart} 0%, ${heroEnd} 100%)`,
        heroBorder,
        primary,
        primaryText,
        accent,
        accentSoft,
        accentBorder: accent,
        priceColor: isDark ? primary : text,
        text,
        muted,
        promoBg: `linear-gradient(135deg, ${primary} 0%, ${promoEnd} 100%)`,
        promoTextColor: primaryText,
        promoBadgeBg,
        promoBadgeText,
        scrimColor: `${sr}, ${sg}, ${sb}`,
    };
}

export function getStorefrontTheme(
    themeId?: string | null,
    customColors?: StoreCustomColors | null
): StorefrontTheme {
    const normalized = themeId?.toLowerCase();
    if (normalized === 'custom') {
        return buildCustomStorefrontTheme(customColors);
    }
    return STOREFRONT_THEMES.find((t) => t.id === normalized) || STOREFRONT_THEMES[0];
}
