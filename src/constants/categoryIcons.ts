import {
    Apple,
    Award,
    BadgePercent,
    Banana,
    Bean,
    BeanOff,
    Beef,
    Beer,
    BookOpen,
    Bookmark,
    BottleWine,
    Box,
    Brush,
    Cake,
    CakeSlice,
    Calendar,
    Camera,
    Candy,
    CandyCane,
    Carrot,
    Cat,
    CheckCircle2,
    ChefHat,
    Cherry,
    Citrus,
    Clock,
    Coffee,
    Cookie,
    CookingPot,
    Croissant,
    Crown,
    CupSoda,
    Dessert,
    Dog,
    Donut,
    Drumstick,
    Egg,
    EggFried,
    Fish,
    FishOff,
    Flame,
    Flower,
    Flower2,
    Footprints,
    Gem,
    Gift,
    GlassWater,
    Glasses,
    Grape,
    Grid2x2,
    Ham,
    Hamburger,
    Heart,
    Home,
    IceCreamBowl,
    IceCreamCone,
    Layers,
    LayoutGrid,
    Leaf,
    Lollipop,
    MapPin,
    Martini,
    Medal,
    Milk,
    MilkOff,
    Moon,
    Music,
    Nut,
    NutOff,
    Package,
    Paintbrush,
    Palette,
    PartyPopper,
    PawPrint,
    Percent,
    Pizza,
    Popcorn,
    Popsicle,
    Ribbon,
    Salad,
    Sandwich,
    Scissors,
    Shirt,
    ShoppingBag,
    ShoppingBasket,
    ShoppingCart,
    Shrimp,
    Smile,
    Snowflake,
    Soup,
    Sparkles,
    Sprout,
    Star,
    Store,
    Sun,
    Tag,
    ThumbsUp,
    Ticket,
    Trophy,
    Truck,
    Utensils,
    UtensilsCrossed,
    Vegan,
    Watch,
    Wheat,
    WheatOff,
    Wine,
    Zap,
    Bone,
    type LucideIcon,
} from 'lucide-react';

export type CategoryIconGroup =
    | 'all'
    | 'confeitaria'
    | 'salgados'
    | 'bebidas'
    | 'naturais'
    | 'festas'
    | 'comercio'
    | 'geral';

export interface CategoryIconGroupOption {
    key: CategoryIconGroup;
    label: string;
}

export const CATEGORY_ICON_GROUPS: CategoryIconGroupOption[] = [
    { key: 'all', label: 'Todos' },
    { key: 'confeitaria', label: 'Doces & Confeitaria' },
    { key: 'salgados', label: 'Salgados & Refeições' },
    { key: 'bebidas', label: 'Cafés & Bebidas' },
    { key: 'naturais', label: 'Frutas & Saudáveis' },
    { key: 'festas', label: 'Festas, Kits & Presentes' },
    { key: 'comercio', label: 'Loja, Promoções & Entrega' },
    { key: 'geral', label: 'Moda, Arte, Pet & Geral' },
];

export interface CategoryIconOption {
    key: string;
    label: string;
    icon: LucideIcon;
    color: string;
    group: Exclude<CategoryIconGroup, 'all'>;
    keywords: string[];
}

export const CATEGORY_ICONS: CategoryIconOption[] = [
    // Doces & Confeitaria
    { key: 'cake', label: 'Bolo', icon: Cake, color: '#DB2777', group: 'confeitaria', keywords: ['bolo', 'aniversario', 'festa', 'decorado', 'confeitaria', 'torta'] },
    { key: 'cake-slice', label: 'Fatia', icon: CakeSlice, color: '#E11D48', group: 'confeitaria', keywords: ['fatia', 'pedaço', 'bolo', 'torta', 'cheesecake', 'sobremesa'] },
    { key: 'dessert', label: 'Sobremesa', icon: Dessert, color: '#EC4899', group: 'confeitaria', keywords: ['sobremesa', 'pudim', 'flan', 'mousse', 'doce', 'copo da felicidade'] },
    { key: 'cookie', label: 'Biscoito / Cupcake', icon: Cookie, color: '#D97706', group: 'confeitaria', keywords: ['biscoito', 'cookie', 'cupcake', 'bolacha', 'assado', 'forno'] },
    { key: 'candy', label: 'Docinho / Bala', icon: Candy, color: '#7C3AED', group: 'confeitaria', keywords: ['doce', 'docinho', 'brigadeiro', 'beijinho', 'bala', 'trufa', 'bombom'] },
    { key: 'candy-cane', label: 'Doce Natalino', icon: CandyCane, color: '#DC2626', group: 'confeitaria', keywords: ['natal', 'bengala', 'doce', 'sazonal', 'festivo'] },
    { key: 'lollipop', label: 'Pirulito', icon: Lollipop, color: '#F43F5E', group: 'confeitaria', keywords: ['pirulito', 'doce', 'infantil', 'festa', 'suspiro'] },
    { key: 'donut', label: 'Donut / Rosquinha', icon: Donut, color: '#EA580C', group: 'confeitaria', keywords: ['donut', 'rosquinha', 'sonho', 'confeitaria', 'cobertura'] },
    { key: 'ice-cream', label: 'Sorvete / Gelato', icon: IceCreamCone, color: '#0284C7', group: 'confeitaria', keywords: ['sorvete', 'casquinha', 'gelato', 'gelado', 'verao'] },
    { key: 'ice-cream-bowl', label: 'Açaí / Taça', icon: IceCreamBowl, color: '#7E22CE', group: 'confeitaria', keywords: ['acai', 'taca', 'sorvete', 'tigela', 'sundae', 'brownie'] },
    { key: 'popsicle', label: 'Picolé / Geladinho', icon: Popsicle, color: '#06B6D4', group: 'confeitaria', keywords: ['picole', 'geladinho', 'sacole', 'chup chup', 'paleta', 'dindim'] },
    { key: 'croissant', label: 'Pão / Folhado', icon: Croissant, color: '#B45309', group: 'confeitaria', keywords: ['pao', 'croissant', 'folhado', 'padaria', 'bakery', 'forno'] },
    { key: 'egg', label: 'Ovos / Páscoa', icon: Egg, color: '#CA8A04', group: 'confeitaria', keywords: ['ovo', 'pascoa', 'ovo de colher', 'chocolate', 'confeitaria'] },
    { key: 'popcorn', label: 'Pipoca Gourmet', icon: Popcorn, color: '#D97706', group: 'confeitaria', keywords: ['pipoca', 'pipoca gourmet', 'caramelo', 'ninho', 'cinema'] },
    { key: 'snowflake', label: 'Gelado / Congelado', icon: Snowflake, color: '#0EA5E9', group: 'confeitaria', keywords: ['gelado', 'congelado', 'frio', 'tortagelada', 'sobremesa gelada'] },

    // Salgados & Refeições
    { key: 'pizza', label: 'Pizza / Torta', icon: Pizza, color: '#DC2626', group: 'salgados', keywords: ['pizza', 'torta', 'esfiha', 'calzone', 'massa', 'salgado'] },
    { key: 'sandwich', label: 'Lanche / Salgado', icon: Sandwich, color: '#EA580C', group: 'salgados', keywords: ['lanche', 'sanduiche', 'salgado', 'natural', 'baguete', 'croissant'] },
    { key: 'hamburger', label: 'Hambúrguer', icon: Hamburger, color: '#B45309', group: 'salgados', keywords: ['hamburguer', 'burger', 'lanche', 'artesanal', 'cheese', 'xtudo'] },
    { key: 'utensils', label: 'Refeição / Prato', icon: UtensilsCrossed, color: '#059669', group: 'salgados', keywords: ['refeicao', 'prato', 'marmita', 'almoco', 'jantar', 'executivo'] },
    { key: 'utensils-simple', label: 'Menu / Marmita', icon: Utensils, color: '#0D9488', group: 'salgados', keywords: ['marmita', 'cardapio', 'refeicao', 'talher', 'almoco'] },
    { key: 'chef-hat', label: 'Especial do Chef', icon: ChefHat, color: '#0F172A', group: 'salgados', keywords: ['chef', 'especial', 'artesanal', 'receita', 'assinatura', 'gourmet'] },
    { key: 'cooking-pot', label: 'Prato Quente / Panela', icon: CookingPot, color: '#C2410C', group: 'salgados', keywords: ['panela', 'caseiro', 'feijoada', 'ensopado', 'escondidinho', 'lasanha'] },
    { key: 'soup', label: 'Caldo / Pote', icon: Soup, color: '#D97706', group: 'salgados', keywords: ['caldo', 'sopa', 'creme', 'tigela', 'bolo de pote', 'pote'] },
    { key: 'egg-fried', label: 'Café da Manhã / Brunch', icon: EggFried, color: '#EAB308', group: 'salgados', keywords: ['brunch', 'cafe da manha', 'omelete', 'tapioca', 'crepioca'] },
    { key: 'ham', label: 'Frios / Empada', icon: Ham, color: '#E11D48', group: 'salgados', keywords: ['carne', 'frios', 'tabua', 'presunto', 'charcutaria', 'coxinha'] },
    { key: 'drumstick', label: 'Frango / Assados', icon: Drumstick, color: '#B45309', group: 'salgados', keywords: ['frango', 'assado', 'salgado', 'espetinho', 'porcao'] },
    { key: 'beef', label: 'Churrasco / Carnes', icon: Beef, color: '#991B1B', group: 'salgados', keywords: ['carne', 'churrasco', 'bife', 'picanha', 'espetinho'] },
    { key: 'fish', label: 'Peixes / Sushi', icon: Fish, color: '#0284C7', group: 'salgados', keywords: ['peixe', 'sushi', 'oriental', 'poke', 'salmao', 'frutos do mar'] },
    { key: 'shrimp', label: 'Frutos do Mar', icon: Shrimp, color: '#EA580C', group: 'salgados', keywords: ['camarao', 'frutos do mar', 'moqueca', 'risoto', 'empadao'] },

    // Cafés & Bebidas
    { key: 'coffee', label: 'Café / Quente', icon: Coffee, color: '#78350F', group: 'bebidas', keywords: ['cafe', 'cappuccino', 'chocolate quente', 'espresso', 'cha', 'xicara'] },
    { key: 'cup-soda', label: 'Bebida / Gelado', icon: CupSoda, color: '#2563EB', group: 'bebidas', keywords: ['bebida', 'refrigerante', 'suco', 'milkshake', 'soda italiana', 'copo'] },
    { key: 'glass-water', label: 'Água / Suco Natural', icon: GlassWater, color: '#06B6D4', group: 'bebidas', keywords: ['agua', 'suco', 'limonada', 'refrescante', 'detox', 'vitamina'] },
    { key: 'wine', label: 'Vinho / Taça', icon: Wine, color: '#9F1239', group: 'bebidas', keywords: ['vinho', 'espumante', 'taca', 'brinde', 'harmonizacao'] },
    { key: 'bottle-wine', label: 'Garrafa / Licor', icon: BottleWine, color: '#7F1D1D', group: 'bebidas', keywords: ['garrafa', 'licor', 'vinho', 'azeite', 'geleia', 'xarope'] },
    { key: 'beer', label: 'Cerveja / Chopp', icon: Beer, color: '#D97706', group: 'bebidas', keywords: ['cerveja', 'chopp', 'artesanal', 'happy hour', 'caneca'] },
    { key: 'martini', label: 'Drinks / Coquetéis', icon: Martini, color: '#9333EA', group: 'bebidas', keywords: ['drink', 'coquetel', 'batida', 'festa', 'bar'] },
    { key: 'milk', label: 'Lácteos / Iogurte', icon: Milk, color: '#38BDF8', group: 'bebidas', keywords: ['leite', 'iogurte', 'kefir', 'vitamina', 'coalhada', 'shake'] },

    // Frutas & Saudáveis
    { key: 'salad', label: 'Fit / Saudável', icon: Salad, color: '#16A34A', group: 'naturais', keywords: ['fit', 'salada', 'saudavel', 'low carb', 'light', 'bowl'] },
    { key: 'apple', label: 'Natural / Frutas', icon: Apple, color: '#15803D', group: 'naturais', keywords: ['fruta', 'maca', 'natural', 'organico', 'lancheira'] },
    { key: 'cherry', label: 'Frutas Vermelhas', icon: Cherry, color: '#BE123C', group: 'naturais', keywords: ['cereja', 'morango', 'framboesa', 'frutas vermelhas', 'geleia'] },
    { key: 'banana', label: 'Banana / Tropical', icon: Banana, color: '#CA8A04', group: 'naturais', keywords: ['banana', 'tropical', 'banoffee', 'vitamina', 'fruta'] },
    { key: 'citrus', label: 'Cítricos / Limão', icon: Citrus, color: '#F59E0B', group: 'naturais', keywords: ['limao', 'laranja', 'maracuja', 'citrico', 'torta de limao'] },
    { key: 'grape', label: 'Uva / Açaí', icon: Grape, color: '#7C3AED', group: 'naturais', keywords: ['uva', 'bombom de uva', 'fruta', 'vinho', 'suco'] },
    { key: 'carrot', label: 'Bolo de Cenoura / Legumes', icon: Carrot, color: '#EA580C', group: 'naturais', keywords: ['cenoura', 'bolo de cenoura', 'legumes', 'hortifruti', 'natural'] },
    { key: 'nut', label: 'Castanhas / Nozes', icon: Nut, color: '#92400E', group: 'naturais', keywords: ['castanha', 'nozes', 'amendoim', 'pistache', 'avela', 'pacoca'] },
    { key: 'bean', label: 'Grãos / Café / Cacau', icon: Bean, color: '#78350F', group: 'naturais', keywords: ['graos', 'cacau', 'cafe', 'granola', 'sementes'] },
    { key: 'wheat', label: 'Massas / Trigo', icon: Wheat, color: '#D97706', group: 'naturais', keywords: ['trigo', 'massa', 'pao artesanal', 'fermentacao natural', 'farinha'] },
    { key: 'leaf', label: 'Natural / Orgânico', icon: Leaf, color: '#22C55E', group: 'naturais', keywords: ['folha', 'natural', 'organico', 'cha', 'ervas', 'hortela'] },
    { key: 'sprout', label: 'Fresco / Artesanal', icon: Sprout, color: '#10B981', group: 'naturais', keywords: ['broto', 'fresco', 'verde', 'saudavel', 'natural'] },
    { key: 'vegan', label: 'Vegano / Plant-Based', icon: Vegan, color: '#16A34A', group: 'naturais', keywords: ['vegano', 'vegetariano', 'sem origem animal', 'plant based'] },
    { key: 'wheat-off', label: 'Sem Glúten', icon: WheatOff, color: '#B45309', group: 'naturais', keywords: ['sem gluten', 'celiaco', 'gluten free', 'restricao'] },
    { key: 'milk-off', label: 'Sem Lactose', icon: MilkOff, color: '#0284C7', group: 'naturais', keywords: ['sem lactose', 'zero lactose', 'aplv', 'restricao'] },
    { key: 'nut-off', label: 'Sem Oleaginosas', icon: NutOff, color: '#7C2D12', group: 'naturais', keywords: ['sem amendoim', 'sem castanha', 'alergicos'] },
    { key: 'bean-off', label: 'Zero Soja', icon: BeanOff, color: '#64748B', group: 'naturais', keywords: ['sem soja', 'alergicos', 'diet'] },
    { key: 'fish-off', label: 'Sem Frutos do Mar', icon: FishOff, color: '#0369A1', group: 'naturais', keywords: ['sem peixe', 'vegetariano', 'restricao'] },

    // Festas, Kits & Presentes
    { key: 'gift', label: 'Kit / Presente', icon: Gift, color: '#9333EA', group: 'festas', keywords: ['presente', 'kit', 'cesta', 'mimo', 'lembrancinha', 'dia das maes', 'namorados'] },
    { key: 'party-popper', label: 'Festa / Eventos', icon: PartyPopper, color: '#EC4899', group: 'festas', keywords: ['festa', 'evento', 'aniversario', 'comemoracao', 'buffet', 'kit festa'] },
    { key: 'ribbon', label: 'Laço / Lembrancinha', icon: Ribbon, color: '#DB2777', group: 'festas', keywords: ['laco', 'lembrancinha', 'casamento', 'batizado', 'maternidade', 'embrulho'] },
    { key: 'flower', label: 'Delicado / Floral', icon: Flower2, color: '#DB2777', group: 'festas', keywords: ['flor', 'floral', 'delicado', 'primavera', 'buque', 'dia das maes'] },
    { key: 'flower-classic', label: 'Jardim / Botânico', icon: Flower, color: '#E11D48', group: 'festas', keywords: ['flor', 'botanico', 'aromatizante', 'decoracao', 'presente'] },
    { key: 'sparkles', label: 'Artesanal / Luxo', icon: Sparkles, color: '#D97706', group: 'festas', keywords: ['brilho', 'luxo', 'especial', 'edicao limitada', 'premium', 'ouro'] },
    { key: 'crown', label: 'Linha Premium / VIP', icon: Crown, color: '#CA8A04', group: 'festas', keywords: ['coroa', 'premium', 'linha real', 'ouro', 'vip', 'exclusivo'] },
    { key: 'gem', label: 'Gourmet / Joia', icon: Gem, color: '#6366F1', group: 'festas', keywords: ['gourmet', 'joia', 'diamante', 'requinte', 'fino'] },
    { key: 'heart', label: 'Favoritos / Amor', icon: Heart, color: '#EF4444', group: 'festas', keywords: ['favorito', 'amor', 'coracao', 'namorados', 'queridinho'] },
    { key: 'package', label: 'Caixa / Combo', icon: Package, color: '#6366F1', group: 'festas', keywords: ['caixa', 'combo', 'cento', 'kit', 'box', 'encomenda'] },
    { key: 'box', label: 'Embalagem / Box', icon: Box, color: '#4F46E5', group: 'festas', keywords: ['box', 'embalagem', 'marmitinha', 'pote', 'delivery'] },

    // Loja, Promoções & Entrega
    { key: 'flame', label: 'Em Alta / Mais Vendidos', icon: Flame, color: '#EA580C', group: 'comercio', keywords: ['fogo', 'em alta', 'quente', 'mais vendido', 'popular', 'picante'] },
    { key: 'star', label: 'Destaque', icon: Star, color: '#EAB308', group: 'comercio', keywords: ['estrela', 'destaque', 'top', 'recomendado', 'lancamento'] },
    { key: 'award', label: 'Mais Pedido', icon: Award, color: '#0D9488', group: 'comercio', keywords: ['premio', 'medalha', 'mais pedido', 'campeao', 'selo'] },
    { key: 'medal', label: 'Seleção Ouro', icon: Medal, color: '#D97706', group: 'comercio', keywords: ['medalha', 'qualidade', 'ouro', 'excelencia'] },
    { key: 'trophy', label: 'Campeão de Vendas', icon: Trophy, color: '#CA8A04', group: 'comercio', keywords: ['trofeu', 'campeao', 'top 1', 'lider'] },
    { key: 'percent', label: 'Promoção / Oferta', icon: Percent, color: '#DC2626', group: 'comercio', keywords: ['promocao', 'desconto', 'oferta', 'liquidacao', 'off'] },
    { key: 'badge-percent', label: 'Desconto Especial', icon: BadgePercent, color: '#E11D48', group: 'comercio', keywords: ['desconto', 'cupom', 'oferta', 'promocao', 'queima'] },
    { key: 'ticket', label: 'Vale / Voucher', icon: Ticket, color: '#7C3AED', group: 'comercio', keywords: ['vale', 'ingresso', 'voucher', 'cupom', 'combo'] },
    { key: 'shopping-bag', label: 'Encomenda', icon: ShoppingBag, color: '#0284C7', group: 'comercio', keywords: ['sacola', 'encomenda', 'compra', 'loja', 'takeaway'] },
    { key: 'shopping-basket', label: 'Cesta / Feira', icon: ShoppingBasket, color: '#059669', group: 'comercio', keywords: ['cesta', 'cafe da manha', 'feira', 'hortifruti', 'padaria'] },
    { key: 'shopping-cart', label: 'Pronta Entrega', icon: ShoppingCart, color: '#2563EB', group: 'comercio', keywords: ['carrinho', 'compra', 'atacado', 'pronta entrega'] },
    { key: 'store', label: 'Balcão / Loja', icon: Store, color: '#0F766E', group: 'comercio', keywords: ['loja', 'vitrine', 'balcao', 'retirada', 'ponto fisico'] },
    { key: 'truck', label: 'Delivery / Frete', icon: Truck, color: '#0369A1', group: 'comercio', keywords: ['entrega', 'delivery', 'frete', 'encomenda', 'moto', 'transporte'] },
    { key: 'zap', label: 'Pronta Entrega / Rápido', icon: Zap, color: '#EAB308', group: 'comercio', keywords: ['rapido', 'express', 'hoje', 'agora', 'relampago'] },
    { key: 'clock', label: 'Sob Encomenda / Horário', icon: Clock, color: '#475569', group: 'comercio', keywords: ['horario', 'encomenda', 'antecedencia', 'prazo', 'agendamento'] },
    { key: 'calendar', label: 'Agenda / Datas', icon: Calendar, color: '#2563EB', group: 'comercio', keywords: ['calendario', 'agenda', 'sazonal', 'mensal', 'data'] },
    { key: 'tag', label: 'Categoria', icon: Tag, color: '#64748B', group: 'comercio', keywords: ['etiqueta', 'categoria', 'preco', 'tag'] },

    // Moda, Arte, Pet & Geral
    { key: 'palette', label: 'Artesanato / Pintura', icon: Palette, color: '#9333EA', group: 'geral', keywords: ['artesanato', 'arte', 'cor', 'personalizado', 'pintura'] },
    { key: 'brush', label: 'Beleza / Maquiagem', icon: Brush, color: '#DB2777', group: 'geral', keywords: ['beleza', 'maquiagem', 'pincel', 'estetica', 'artesanal'] },
    { key: 'paintbrush', label: 'Personalizados', icon: Paintbrush, color: '#0284C7', group: 'geral', keywords: ['personalizado', 'decoracao', 'papelaria', 'feito a mao'] },
    { key: 'scissors', label: 'Papelaria / Costura', icon: Scissors, color: '#E11D48', group: 'geral', keywords: ['papelaria', 'costura', 'recorte', 'topo de bolo', 'personalizado'] },
    { key: 'shirt', label: 'Moda / Vestuário', icon: Shirt, color: '#2563EB', group: 'geral', keywords: ['roupa', 'moda', 'camiseta', 'vestuario', 'avental'] },
    { key: 'watch', label: 'Acessórios / Relógios', icon: Watch, color: '#475569', group: 'geral', keywords: ['acessorio', 'relogio', 'pulseira', 'bijuteria'] },
    { key: 'glasses', label: 'Estilo / Ótica', icon: Glasses, color: '#0F172A', group: 'geral', keywords: ['oculos', 'estilo', 'acessorio', 'leitura'] },
    { key: 'footprints', label: 'Infantil / Calçados', icon: Footprints, color: '#0EA5E9', group: 'geral', keywords: ['bebe', 'infantil', 'calcado', 'sapato', 'passo'] },
    { key: 'paw-print', label: 'Pet / Padaria Pet', icon: PawPrint, color: '#B45309', group: 'geral', keywords: ['pet', 'cachorro', 'gato', 'petisco', 'animal', 'biscoito pet'] },
    { key: 'dog', label: 'Cães', icon: Dog, color: '#92400E', group: 'geral', keywords: ['cachorro', 'cao', 'pet', 'bolo pet', 'dog'] },
    { key: 'cat', label: 'Gatos', icon: Cat, color: '#7C3AED', group: 'geral', keywords: ['gato', 'felino', 'pet', 'cat'] },
    { key: 'bone', label: 'Petiscos Pet', icon: Bone, color: '#D97706', group: 'geral', keywords: ['osso', 'petisco', 'cachorro', 'pet'] },
    { key: 'sun', label: 'Verão / Dia', icon: Sun, color: '#F59E0B', group: 'geral', keywords: ['sol', 'verao', 'dia', 'manha', 'calor'] },
    { key: 'moon', label: 'Noite / Jantar', icon: Moon, color: '#4F46E5', group: 'geral', keywords: ['noite', 'lua', 'jantar', 'noturno'] },
    { key: 'home', label: 'Caseiro / Casa', icon: Home, color: '#059669', group: 'geral', keywords: ['caseiro', 'casa', 'artesanal', 'familia', 'lar'] },
    { key: 'map-pin', label: 'Local / Retirada', icon: MapPin, color: '#DC2626', group: 'geral', keywords: ['endereco', 'local', 'retirada', 'regiao', 'mapa'] },
    { key: 'music', label: 'Eventos / Música', icon: Music, color: '#7C3AED', group: 'geral', keywords: ['musica', 'festa', 'show', 'evento'] },
    { key: 'camera', label: 'Ensaio / Fotos', icon: Camera, color: '#334155', group: 'geral', keywords: ['foto', 'camera', 'smash the cake', 'registro'] },
    { key: 'book-open', label: 'Catálogo / Apostila', icon: BookOpen, color: '#0369A1', group: 'geral', keywords: ['cardapio', 'livro', 'apostila', 'receita', 'ebook'] },
    { key: 'bookmark', label: 'Salvos / Coleção', icon: Bookmark, color: '#0D9488', group: 'geral', keywords: ['salvo', 'colecao', 'marcador', 'especial'] },
    { key: 'thumbs-up', label: 'Recomendados', icon: ThumbsUp, color: '#16A34A', group: 'geral', keywords: ['aprovado', 'curtido', 'recomendado', 'otimo'] },
    { key: 'smile', label: 'Kids / Alegria', icon: Smile, color: '#F59E0B', group: 'geral', keywords: ['infantil', 'crianca', 'feliz', 'sorriso', 'kids'] },
    { key: 'check-circle', label: 'Garantia / Qualidade', icon: CheckCircle2, color: '#059669', group: 'geral', keywords: ['aprovado', 'qualidade', 'certificado', 'garantia'] },
    { key: 'layers', label: 'Camadas / Recheios', icon: Layers, color: '#6366F1', group: 'geral', keywords: ['camadas', 'recheio', 'adicionais', 'tamanhos'] },
    { key: 'grid-2x2', label: 'Sortidos / Variados', icon: Grid2x2, color: '#475569', group: 'geral', keywords: ['sortido', 'variado', 'mix', 'selecao'] },
    { key: 'layout-grid', label: 'Todos / Grade', icon: LayoutGrid, color: '#B45309', group: 'geral', keywords: ['todos', 'grade', 'completo', 'cardapio'] },
];

function normalizeSearchText(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

export function filterCategoryIcons(
    search: string,
    group: CategoryIconGroup = 'all'
): CategoryIconOption[] {
    const query = normalizeSearchText(search);
    return CATEGORY_ICONS.filter((opt) => {
        if (group !== 'all' && opt.group !== group) {
            return false;
        }
        if (!query) {
            return true;
        }
        return (
            normalizeSearchText(opt.label).includes(query) ||
            normalizeSearchText(opt.key).includes(query) ||
            opt.keywords.some((kw) => normalizeSearchText(kw).includes(query))
        );
    });
}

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
        CATEGORY_ICONS.find((item) => item.key === 'tag') ||
        CATEGORY_ICONS[0]
    );
}
