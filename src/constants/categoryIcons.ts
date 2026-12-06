import {
    Apple,
    Award,
    Cake,
    CakeSlice,
    Candy,
    ChefHat,
    Cherry,
    Coffee,
    Cookie,
    Croissant,
    CupSoda,
    Egg,
    Flame,
    Flower2,
    Gift,
    Heart,
    IceCreamCone,
    LayoutGrid,
    Package,
    PartyPopper,
    Pizza,
    Salad,
    Sandwich,
    ShoppingBag,
    Soup,
    Sparkles,
    Star,
    Tag,
    UtensilsCrossed,
    type LucideIcon,
} from 'lucide-react';

export interface CategoryIconOption {
    key: string;
    label: string;
    icon: LucideIcon;
    color: string;
}

export const CATEGORY_ICONS: CategoryIconOption[] = [
    { key: 'cake', label: 'Bolo', icon: Cake, color: '#DB2777' },
    { key: 'cake-slice', label: 'Fatia', icon: CakeSlice, color: '#E11D48' },
    { key: 'cookie', label: 'Biscoito / Cupcake', icon: Cookie, color: '#D97706' },
    { key: 'candy', label: 'Docinho / Bala', icon: Candy, color: '#7C3AED' },
    { key: 'ice-cream', label: 'Sorvete / Gelato', icon: IceCreamCone, color: '#0284C7' },
    { key: 'croissant', label: 'Pão / Folhado', icon: Croissant, color: '#B45309' },
    { key: 'coffee', label: 'Café / Quente', icon: Coffee, color: '#78350F' },
    { key: 'cup-soda', label: 'Bebida / Gelado', icon: CupSoda, color: '#2563EB' },
    { key: 'pizza', label: 'Pizza / Torta', icon: Pizza, color: '#DC2626' },
    { key: 'sandwich', label: 'Lanche / Salgado', icon: Sandwich, color: '#EA580C' },
    { key: 'utensils', label: 'Refeição / Prato', icon: UtensilsCrossed, color: '#059669' },
    { key: 'chef-hat', label: 'Especial do Chef', icon: ChefHat, color: '#0F172A' },
    { key: 'salad', label: 'Fit / Saudável', icon: Salad, color: '#16A34A' },
    { key: 'soup', label: 'Caldo / Pote', icon: Soup, color: '#D97706' },
    { key: 'egg', label: 'Ovos / Páscoa', icon: Egg, color: '#CA8A04' },
    { key: 'cherry', label: 'Frutas Vermelhas', icon: Cherry, color: '#BE123C' },
    { key: 'apple', label: 'Natural / Frutas', icon: Apple, color: '#15803D' },
    { key: 'gift', label: 'Kit / Presente', icon: Gift, color: '#9333EA' },
    { key: 'party-popper', label: 'Festa / Eventos', icon: PartyPopper, color: '#EC4899' },
    { key: 'flame', label: 'Em Alta', icon: Flame, color: '#EA580C' },
    { key: 'sparkles', label: 'Artesanal / Luxo', icon: Sparkles, color: '#D97706' },
    { key: 'star', label: 'Destaque', icon: Star, color: '#EAB308' },
    { key: 'award', label: 'Mais Pedido', icon: Award, color: '#0D9488' },
    { key: 'heart', label: 'Favoritos', icon: Heart, color: '#EF4444' },
    { key: 'shopping-bag', label: 'Encomenda', icon: ShoppingBag, color: '#0284C7' },
    { key: 'package', label: 'Caixa / Combo', icon: Package, color: '#6366F1' },
    { key: 'flower', label: 'Delicado / Floral', icon: Flower2, color: '#DB2777' },
    { key: 'tag', label: 'Categoria', icon: Tag, color: '#64748B' },
    { key: 'layout-grid', label: 'Todos / Grade', icon: LayoutGrid, color: '#B45309' },
];

export function getCategoryIconByKey(
    key?: string | null,
    fallbackKey = 'tag'
): CategoryIconOption {
    const normalized = key?.trim().toLowerCase();
    if (normalized) {
        const match = CATEGORY_ICONS.find((item) => item.key === normalized);
        if (match) return match;
    }
    return (
        CATEGORY_ICONS.find((item) => item.key === fallbackKey) ||
        CATEGORY_ICONS[CATEGORY_ICONS.length - 2]
    );
}
