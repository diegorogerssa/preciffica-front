import { useEffect, useState } from 'react';
import {
    ActionIcon,
    Alert,
    Badge,
    Box,
    Button,
    Card,
    Center,
    Divider,
    FileInput,
    Group,
    Image,
    Loader,
    Modal,
    SimpleGrid,
    Stack,
    Switch,
    Text,
    Textarea,
    TextInput,
    Title,
    UnstyledButton,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    AlertTriangle,
    ArrowDown,
    ArrowRight,
    ArrowUp,
    Cake,
    Check,
    Copy,
    ExternalLink,
    FolderPlus,
    ListChecks,
    Palette,
    Pencil,
    Plus,
    RotateCcw,
    Sparkles,
    Store,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import {
    api,
    type StoreCategory,
    type StoreCheckoutField,
    type StoreCheckoutFieldType,
} from '../services/api';
import { useAuth } from '../contexts/authContextDef';
import { STOREFRONT_THEMES, getStorefrontTheme } from '../constants/storefrontThemes';
import { ResponsiveSelect } from '../components/ResponsiveSelect';
import { ConfirmModal } from '../components/ConfirmModal';

const FIELD_TYPE_OPTIONS: { value: StoreCheckoutFieldType; label: string }[] = [
    { value: 'text', label: 'Texto curto' },
    { value: 'textarea', label: 'Texto longo (observação)' },
    { value: 'number', label: 'Número' },
    { value: 'date', label: 'Data' },
    { value: 'select', label: 'Lista suspensa (Select)' },
    { value: 'radio', label: 'Escolha única (Radio)' },
    { value: 'checkbox', label: 'Múltipla escolha (Checkbox)' },
];

const OPTION_TYPES = new Set<StoreCheckoutFieldType>(['select', 'radio', 'checkbox']);

const DEFAULT_CHECKOUT_FIELDS: StoreCheckoutField[] = [
    {
        id: 'customer_name',
        label: 'Seu nome',
        type: 'text',
        placeholder: 'Ex: Maria Silva',
        required: false,
        options: [],
    },
    {
        id: 'delivery_type',
        label: 'Recebimento',
        type: 'radio',
        placeholder: null,
        required: false,
        options: ['Retirada no local', 'Entrega', 'A combinar'],
    },
    {
        id: 'order_notes',
        label: 'Observação',
        type: 'textarea',
        placeholder: 'Ex: Recheio de ninho, horário desejado...',
        required: false,
        options: [],
    },
];

function Storefront() {
    const { user, updateUserState } = useAuth();

    // General storefront settings
    const [catalogEnabled, setCatalogEnabled] = useState(user?.catalogEnabled ?? false);
    const [storeName, setStoreName] = useState(user?.storeName || '');
    const [storeBio, setStoreBio] = useState(user?.storeBio || '');
    const [storeWhatsApp, setStoreWhatsApp] = useState(user?.storeWhatsApp || '');
    const [storeLogoUrl, setStoreLogoUrl] = useState(user?.storeLogoUrl || '');
    const [storeLogoPublicId, setStoreLogoPublicId] = useState(user?.storeLogoPublicId || '');

    // Theme, visibility toggles & banner
    const [storeTheme, setStoreTheme] = useState(user?.storeTheme || 'sweet-gold');
    const [showBanner, setShowBanner] = useState(user?.showBanner ?? true);
    const [showFeaturedSection, setShowFeaturedSection] = useState(user?.showFeaturedSection ?? true);
    const [storeBannerTitle, setStoreBannerTitle] = useState(user?.storeBannerTitle || '');
    const [storeBannerSubtitle, setStoreBannerSubtitle] = useState(user?.storeBannerSubtitle || '');
    const [storeBannerImageUrl, setStoreBannerImageUrl] = useState(user?.storeBannerImageUrl || '');
    const [storeBannerImagePublicId, setStoreBannerImagePublicId] = useState(user?.storeBannerImagePublicId || '');
    const [storePromoTitle, setStorePromoTitle] = useState(user?.storePromoTitle || '');
    const [storePromoSubtitle, setStorePromoSubtitle] = useState(user?.storePromoSubtitle || '');
    const [checkoutFields, setCheckoutFields] = useState<StoreCheckoutField[]>(
        user?.storeCheckoutFields && user.storeCheckoutFields.length > 0
            ? user.storeCheckoutFields
            : DEFAULT_CHECKOUT_FIELDS
    );

    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [uploadingBanner, setUploadingBanner] = useState(false);
    const [savingStore, setSavingStore] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);

    // Categories CRUD state
    const [categories, setCategories] = useState<StoreCategory[]>([]);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [categoryModalOpen, setCategoryModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<StoreCategory | null>(null);
    const [categoryName, setCategoryName] = useState('');
    const [categoryImageUrl, setCategoryImageUrl] = useState('');
    const [categoryImagePublicId, setCategoryImagePublicId] = useState('');
    const [uploadingCategoryImage, setUploadingCategoryImage] = useState(false);
    const [savingCategory, setSavingCategory] = useState(false);
    const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);
    const [deletingCategory, setDeletingCategory] = useState(false);

    // Checkout field builder modal state
    const [fieldModalOpen, setFieldModalOpen] = useState(false);
    const [editingFieldIndex, setEditingFieldIndex] = useState<number | null>(null);
    const [fieldLabel, setFieldLabel] = useState('');
    const [fieldType, setFieldType] = useState<StoreCheckoutFieldType>('text');
    const [fieldPlaceholder, setFieldPlaceholder] = useState('');
    const [fieldRequired, setFieldRequired] = useState(false);
    const [fieldOptions, setFieldOptions] = useState<string[]>([]);
    const [newOptionText, setNewOptionText] = useState('');

    useEffect(() => {
        if (user) {
            setCatalogEnabled(user.catalogEnabled ?? false);
            setStoreName(user.storeName || '');
            setStoreBio(user.storeBio || '');
            setStoreWhatsApp(user.storeWhatsApp || '');
            setStoreLogoUrl(user.storeLogoUrl || '');
            setStoreLogoPublicId(user.storeLogoPublicId || '');
            setStoreTheme(user.storeTheme || 'sweet-gold');
            setShowBanner(user.showBanner ?? true);
            setShowFeaturedSection(user.showFeaturedSection ?? true);
            setStoreBannerTitle(user.storeBannerTitle || '');
            setStoreBannerSubtitle(user.storeBannerSubtitle || '');
            setStoreBannerImageUrl(user.storeBannerImageUrl || '');
            setStoreBannerImagePublicId(user.storeBannerImagePublicId || '');
            setStorePromoTitle(user.storePromoTitle || '');
            setStorePromoSubtitle(user.storePromoSubtitle || '');
            if (user.storeCheckoutFields) {
                setCheckoutFields(user.storeCheckoutFields);
            }
        }
    }, [user]);

    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        setLoadingCategories(true);
        try {
            const res = await api.getCategories();
            if (res.isSuccess && res.data) {
                setCategories(res.data);
            }
        } catch (err) {
            console.error('Error loading categories:', err);
        } finally {
            setLoadingCategories(false);
        }
    };

    const catalogUrl = user ? `${window.location.origin}/cardapio/${user.username}` : '';
    const activeTheme = getStorefrontTheme(storeTheme);

    const handleStoreAssetUpload = async (
        file: File | null,
        target: 'logo' | 'banner'
    ) => {
        if (!file) return;
        const setUploading = target === 'logo' ? setUploadingLogo : setUploadingBanner;
        setUploading(true);
        try {
            const res = await api.uploadStoreImage(file);
            if (res.isSuccess && res.data) {
                if (target === 'logo') {
                    setStoreLogoUrl(res.data.url);
                    setStoreLogoPublicId(res.data.publicId || '');
                } else {
                    setStoreBannerImageUrl(res.data.url);
                    setStoreBannerImagePublicId(res.data.publicId || '');
                }
                notifications.show({
                    title: 'Imagem carregada',
                    message: 'Clique em "Salvar Vitrine" para aplicar as alterações.',
                    color: 'emerald',
                });
            }
        } catch (err) {
            notifications.show({
                title: 'Erro no upload',
                message: err instanceof Error ? err.message : 'Não foi possível enviar a imagem.',
                color: 'red',
            });
        } finally {
            setUploading(false);
        }
    };

    const persistStoreSettings = async (fieldsOverride?: StoreCheckoutField[], silentSuccessMsg?: string) => {
        if (catalogEnabled && user?.emailVerified === false) {
            notifications.show({
                title: 'Confirme seu e-mail',
                message: 'Confirme seu e-mail no banner superior antes de ativar sua Vitrine Online.',
                color: 'yellow',
            });
            return false;
        }
        setSavingStore(true);
        try {
            const res = await api.updateStoreProfile({
                catalogEnabled,
                storeName: storeName.trim() || null,
                storeBio: storeBio.trim() || null,
                storeWhatsApp: storeWhatsApp.trim() || null,
                storeLogoUrl: storeLogoUrl.trim() || null,
                storeLogoPublicId: storeLogoPublicId.trim() || null,
                storeBannerTitle: storeBannerTitle.trim() || null,
                storeBannerSubtitle: storeBannerSubtitle.trim() || null,
                storeBannerImageUrl: storeBannerImageUrl.trim() || null,
                storeBannerImagePublicId: storeBannerImagePublicId.trim() || null,
                storePromoTitle: storePromoTitle.trim() || null,
                storePromoSubtitle: storePromoSubtitle.trim() || null,
                storeTheme,
                showBanner,
                showFeaturedSection,
                storeCheckoutFields: fieldsOverride ?? checkoutFields,
            });
            if (res.isSuccess && res.data) {
                updateUserState(res.data);
                notifications.show({
                    title: 'Vitrine atualizada',
                    message:
                        silentSuccessMsg ||
                        (catalogEnabled
                            ? 'Configurações da vitrine salvas e ativas!'
                            : 'Configurações da vitrine salvas (vitrine desativada).'),
                    color: 'emerald',
                });
                return true;
            }
            notifications.show({
                title: 'Atenção',
                message: res.message || 'Não foi possível salvar a vitrine.',
                color: 'red',
            });
            return false;
        } catch (err) {
            notifications.show({
                title: 'Erro',
                message: err instanceof Error ? err.message : 'Erro ao salvar configurações da vitrine.',
                color: 'red',
            });
            return false;
        } finally {
            setSavingStore(false);
        }
    };

    const handleCopyCatalogUrl = async () => {
        if (!catalogUrl) return;
        try {
            await navigator.clipboard.writeText(catalogUrl);
            setCopiedLink(true);
            notifications.show({
                title: 'Link copiado!',
                message: 'Agora é só colar no WhatsApp ou na bio do Instagram.',
                color: 'emerald',
            });
            window.setTimeout(() => setCopiedLink(false), 2500);
        } catch {
            notifications.show({
                title: 'Atenção',
                message: 'Não foi possível copiar automaticamente. Copie o link exibido.',
                color: 'yellow',
            });
        }
    };

    // Category Modal handlers
    const openCreateCategory = () => {
        setEditingCategory(null);
        setCategoryName('');
        setCategoryImageUrl('');
        setCategoryImagePublicId('');
        setCategoryModalOpen(true);
    };

    const openEditCategory = (cat: StoreCategory) => {
        setEditingCategory(cat);
        setCategoryName(cat.name);
        setCategoryImageUrl(cat.imageUrl || '');
        setCategoryImagePublicId(cat.imagePublicId || '');
        setCategoryModalOpen(true);
    };

    const handleCategoryImageUpload = async (file: File | null) => {
        if (!file) return;
        setUploadingCategoryImage(true);
        try {
            const res = await api.uploadCategoryImage(file);
            if (res.isSuccess && res.data) {
                setCategoryImageUrl(res.data.url);
                setCategoryImagePublicId(res.data.publicId || '');
            }
        } catch (err) {
            notifications.show({
                title: 'Erro no upload',
                message: err instanceof Error ? err.message : 'Não foi possível enviar a imagem da categoria.',
                color: 'red',
            });
        } finally {
            setUploadingCategoryImage(false);
        }
    };

    const handleSaveCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!categoryName.trim()) {
            notifications.show({ title: 'Atenção', message: 'Informe o nome da categoria.', color: 'yellow' });
            return;
        }
        setSavingCategory(true);
        try {
            const payload = {
                name: categoryName.trim(),
                imageUrl: categoryImageUrl.trim() || null,
                imagePublicId: categoryImagePublicId.trim() || null,
                sortOrder: editingCategory ? editingCategory.sortOrder : categories.length,
            };
            const res = editingCategory
                ? await api.updateCategory(editingCategory.id, payload)
                : await api.createCategory(payload);

            if (res.isSuccess) {
                notifications.show({
                    title: 'Sucesso',
                    message: editingCategory ? 'Categoria atualizada!' : 'Categoria criada!',
                    color: 'emerald',
                });
                setCategoryModalOpen(false);
                await loadCategories();
            } else {
                notifications.show({ title: 'Atenção', message: res.message, color: 'red' });
            }
        } catch (err) {
            notifications.show({
                title: 'Erro',
                message: err instanceof Error ? err.message : 'Erro ao salvar categoria.',
                color: 'red',
            });
        } finally {
            setSavingCategory(false);
        }
    };

    const handleDeleteCategory = async () => {
        if (deletingCategoryId === null) return;
        setDeletingCategory(true);
        try {
            const res = await api.deleteCategory(deletingCategoryId);
            if (res.isSuccess) {
                notifications.show({ title: 'Removida', message: 'Categoria removida com sucesso.', color: 'emerald' });
                setDeletingCategoryId(null);
                await loadCategories();
            }
        } catch (err) {
            notifications.show({
                title: 'Erro',
                message: err instanceof Error ? err.message : 'Erro ao remover categoria.',
                color: 'red',
            });
        } finally {
            setDeletingCategory(false);
        }
    };

    // Checkout Field Builder handlers
    const openCreateField = () => {
        setEditingFieldIndex(null);
        setFieldLabel('');
        setFieldType('text');
        setFieldPlaceholder('');
        setFieldRequired(false);
        setFieldOptions([]);
        setNewOptionText('');
        setFieldModalOpen(true);
    };

    const openEditField = (index: number) => {
        const field = checkoutFields[index];
        if (!field) return;
        setEditingFieldIndex(index);
        setFieldLabel(field.label);
        setFieldType(field.type);
        setFieldPlaceholder(field.placeholder || '');
        setFieldRequired(field.required);
        setFieldOptions([...(field.options || [])]);
        setNewOptionText('');
        setFieldModalOpen(true);
    };

    const handleAddFieldOption = () => {
        const trimmed = newOptionText.trim();
        if (!trimmed) return;
        if (fieldOptions.some((o) => o.toLowerCase() === trimmed.toLowerCase())) {
            setNewOptionText('');
            return;
        }
        setFieldOptions((prev) => [...prev, trimmed]);
        setNewOptionText('');
    };

    const handleSaveField = () => {
        const label = fieldLabel.trim();
        if (!label) {
            notifications.show({ title: 'Atenção', message: 'Informe o nome do campo.', color: 'yellow' });
            return;
        }
        if (OPTION_TYPES.has(fieldType) && fieldOptions.length === 0) {
            notifications.show({
                title: 'Adicione opções',
                message: 'Campos de lista, escolha única ou múltipla escolha precisam de pelo menos uma opção.',
                color: 'yellow',
            });
            return;
        }

        const existingId = editingFieldIndex !== null ? checkoutFields[editingFieldIndex]?.id : undefined;
        const generatedId =
            existingId ||
            `${label
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_|_$/g, '') || 'campo'}_${Date.now()}`;

        const nextField: StoreCheckoutField = {
            id: generatedId,
            label,
            type: fieldType,
            placeholder: OPTION_TYPES.has(fieldType) ? null : (fieldPlaceholder.trim() || null),
            required: fieldRequired,
            options: OPTION_TYPES.has(fieldType) ? fieldOptions : [],
        };

        const nextList =
            editingFieldIndex !== null
                ? checkoutFields.map((f, idx) => (idx === editingFieldIndex ? nextField : f))
                : [...checkoutFields, nextField];

        setCheckoutFields(nextList);
        setFieldModalOpen(false);
    };

    const moveField = (index: number, delta: -1 | 1) => {
        const target = index + delta;
        if (target < 0 || target >= checkoutFields.length) return;
        setCheckoutFields((prev) => {
            const copy = [...prev];
            const [item] = copy.splice(index, 1);
            copy.splice(target, 0, item);
            return copy;
        });
    };

    const removeField = (index: number) => {
        setCheckoutFields((prev) => prev.filter((_, idx) => idx !== index));
    };

    return (
        <Stack gap="lg" maw={980} pb="xl">
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Box>
                    <Title order={2}>Vitrine & Cardápio Online</Title>
                    <Text size="sm" c="dimmed">
                        Personalize as cores, seções, categorias e campos do pedido da sua vitrine pública.
                    </Text>
                </Box>
                <Button
                    color="emerald"
                    leftSection={<Sparkles size={16} />}
                    loading={savingStore}
                    disabled={uploadingLogo || uploadingBanner}
                    onClick={() => persistStoreSettings()}
                >
                    Salvar Vitrine
                </Button>
            </Group>

            {user?.emailVerified === false && (
                <Alert color="yellow" variant="light" icon={<AlertTriangle size={16} />}>
                    Para publicar sua Vitrine Online, confirme primeiro seu endereço de e-mail usando o banner no topo da página.
                </Alert>
            )}

            {/* BLOCO 1: Ativação, Dados da Loja e Link */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
                        <Group gap="xs" wrap="nowrap">
                            <Store size={18} color="#d97706" />
                            <Box>
                                <Text fw={700} size="md">1. Dados da Loja & Link Compartilhável</Text>
                                <Text size="xs" c="dimmed">
                                    Ative sua vitrine e informe os dados de contato para receber pedidos no WhatsApp.
                                </Text>
                            </Box>
                        </Group>
                        <Badge color={catalogEnabled ? 'emerald' : 'gray'} variant="light" size="sm">
                            {catalogEnabled ? 'Vitrine Ativa' : 'Vitrine Desativada'}
                        </Badge>
                    </Group>

                    <Switch
                        label="Habilitar Vitrine / Cardápio Online público"
                        description="Você escolhe em cada receita o que fica visível para os clientes."
                        checked={catalogEnabled}
                        disabled={user?.emailVerified === false && !catalogEnabled}
                        onChange={(e) => setCatalogEnabled(e.currentTarget.checked)}
                        color="emerald"
                        size="md"
                    />

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        <TextInput
                            label="Nome da Loja / Confeitaria"
                            placeholder="Ex: Doces da Maria"
                            value={storeName}
                            onChange={(e) => setStoreName(e.currentTarget.value)}
                        />
                        <TextInput
                            label="WhatsApp para Pedidos (com DDD)"
                            placeholder="Ex: 11999998888"
                            description="Apenas números com DDD."
                            value={storeWhatsApp}
                            onChange={(e) => setStoreWhatsApp(e.currentTarget.value)}
                        />
                    </SimpleGrid>

                    <Textarea
                        label="Bio / Descrição da Loja"
                        placeholder="Ex: Bolos artesanais e doces feitos com ingredientes selecionados sob encomenda."
                        minRows={2}
                        value={storeBio}
                        onChange={(e) => setStoreBio(e.currentTarget.value)}
                    />

                    {user && (
                        <Box
                            p="sm"
                            style={{
                                borderRadius: 10,
                                backgroundColor: '#fafaf9',
                                border: '1px solid #e7e5e4',
                            }}
                        >
                            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                                <Box style={{ minWidth: 0, flex: 1 }}>
                                    <Text size="xs" fw={700} c="dimmed">LINK DA SUA VITRINE</Text>
                                    <Text size="sm" fw={600} c="emerald.7" truncate>
                                        {catalogUrl}
                                    </Text>
                                </Box>
                                <Group gap="xs">
                                    <Button
                                        size="xs"
                                        variant="light"
                                        color="emerald"
                                        leftSection={copiedLink ? <Check size={14} /> : <Copy size={14} />}
                                        onClick={handleCopyCatalogUrl}
                                    >
                                        {copiedLink ? 'Copiado!' : 'Copiar link'}
                                    </Button>
                                    {user.catalogEnabled && (
                                        <Button
                                            component="a"
                                            href={catalogUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            size="xs"
                                            variant="default"
                                            leftSection={<ExternalLink size={14} />}
                                        >
                                            Ver Vitrine
                                        </Button>
                                    )}
                                </Group>
                            </Group>
                        </Box>
                    )}
                </Stack>
            </Card>

            {/* BLOCO 2: Paleta de Cores, Exibição de Seções & Banner */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Group gap="xs" wrap="nowrap">
                        <Palette size={18} color="#7c3aed" />
                        <Box>
                            <Text fw={700} size="md">2. Paleta de Cores, Seções & Banner</Text>
                            <Text size="xs" c="dimmed">
                                Escolha a identidade visual da sua vitrine e controle quais seções ficam visíveis.
                            </Text>
                        </Box>
                    </Group>

                    <Box>
                        <Text size="sm" fw={600} mb="xs">Paleta de Cores da Vitrine</Text>
                        <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
                            {STOREFRONT_THEMES.map((theme) => {
                                const selected = theme.id === activeTheme.id;
                                return (
                                    <UnstyledButton
                                        key={theme.id}
                                        onClick={() => setStoreTheme(theme.id)}
                                        style={{
                                            padding: 10,
                                            borderRadius: 12,
                                            border: selected ? `2px solid ${theme.accentBorder}` : '1px solid #e2e8f0',
                                            backgroundColor: selected ? '#f8fafc' : '#ffffff',
                                            transition: 'all 140ms ease',
                                        }}
                                    >
                                        <Group justify="space-between" mb={6} wrap="nowrap">
                                            <Group gap={4} wrap="nowrap">
                                                <Box style={{ width: 16, height: 16, borderRadius: '50%', background: theme.pageBg, border: '1px solid #cbd5e1' }} />
                                                <Box style={{ width: 16, height: 16, borderRadius: '50%', background: theme.primary }} />
                                                <Box style={{ width: 16, height: 16, borderRadius: '50%', background: theme.accent }} />
                                            </Group>
                                            {selected && <Check size={14} color="#059669" />}
                                        </Group>
                                        <Text size="xs" fw={700} c="#0f172a" lh={1.2}>
                                            {theme.name}
                                        </Text>
                                        <Text size="11px" c="dimmed" lineClamp={1}>
                                            {theme.description}
                                        </Text>
                                    </UnstyledButton>
                                );
                            })}
                        </SimpleGrid>
                    </Box>

                    {/* Live Banner Preview */}
                    <Box>
                        <Text size="xs" fw={700} c="dimmed" mb={6}>PRÉVIA AO VIVO DA PALETA E BANNER</Text>
                        <Box
                            p="sm"
                            style={{
                                borderRadius: 16,
                                background: activeTheme.pageBg,
                                border: `1px solid ${activeTheme.cardBorder}`,
                            }}
                        >
                            {showBanner ? (
                                <Box
                                    style={{
                                        position: 'relative',
                                        minHeight: 150,
                                        borderRadius: 16,
                                        overflow: 'hidden',
                                        background: activeTheme.heroBg,
                                        border: `1px solid ${activeTheme.heroBorder}`,
                                        display: 'flex',
                                        alignItems: 'center',
                                    }}
                                >
                                    {storeBannerImageUrl ? (
                                        <Box
                                            style={{
                                                position: 'absolute',
                                                inset: 0,
                                                backgroundImage: `url(${storeBannerImageUrl})`,
                                                backgroundSize: 'cover',
                                                backgroundPosition: 'center right',
                                            }}
                                        />
                                    ) : (
                                        <Center style={{ position: 'absolute', right: 24, opacity: 0.25 }}>
                                            <Cake size={84} color={activeTheme.accent} />
                                        </Center>
                                    )}
                                    <Box
                                        style={{
                                            position: 'absolute',
                                            inset: 0,
                                            background: `linear-gradient(90deg, rgba(${activeTheme.scrimColor}, 0.96) 0%, rgba(${activeTheme.scrimColor}, 0.88) 48%, rgba(${activeTheme.scrimColor}, 0.15) 100%)`,
                                        }}
                                    />
                                    <Stack gap={4} p="md" style={{ position: 'relative', zIndex: 1, maxWidth: '68%' }}>
                                        <Text fz={12} fw={700} c={activeTheme.accent}>
                                            {storeBannerSubtitle.trim() || 'Bolos & Doces artesanais'}
                                        </Text>
                                        <Text fz={20} fw={900} c={activeTheme.text} lh={1.1}>
                                            {storeBannerTitle.trim() || 'A Vida é Mais Doce'}
                                        </Text>
                                        <Box mt={4}>
                                            <Badge
                                                size="md"
                                                radius="xl"
                                                rightSection={<ArrowRight size={12} />}
                                                style={{ backgroundColor: activeTheme.primary, color: activeTheme.primaryText, fontWeight: 800 }}
                                            >
                                                Pedir Agora
                                            </Badge>
                                        </Box>
                                    </Stack>
                                </Box>
                            ) : (
                                <Text size="xs" ta="center" py="md" c={activeTheme.muted}>
                                    Banner Principal ocultado — os clientes verão direto a busca, categorias e produtos com esta paleta.
                                </Text>
                            )}
                        </Box>
                    </Box>

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        <Switch
                            label="Exibir Banner Principal (Hero)"
                            description="Mostra a foto e chamada principal no topo do cardápio."
                            checked={showBanner}
                            onChange={(e) => setShowBanner(e.currentTarget.checked)}
                            color="emerald"
                        />
                        <Switch
                            label='Exibir seção "Mais Pedidos do Momento"'
                            description="Mostra o carrossel de destaques/mais vendidos antes do cardápio."
                            checked={showFeaturedSection}
                            onChange={(e) => setShowFeaturedSection(e.currentTarget.checked)}
                            color="emerald"
                        />
                    </SimpleGrid>

                    <Divider />

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        <Stack gap="xs">
                            <FileInput
                                label="Logo da Loja"
                                placeholder={storeLogoUrl ? 'Trocar logo...' : 'Enviar logo (JPG, PNG, WEBP)'}
                                accept="image/png,image/jpeg,image/webp"
                                leftSection={<Upload size={14} />}
                                disabled={uploadingLogo}
                                value={null}
                                onChange={(file) => handleStoreAssetUpload(file, 'logo')}
                            />
                            {uploadingLogo && (
                                <Group gap="xs">
                                    <Loader size="xs" />
                                    <Text size="xs" c="dimmed">Enviando logo...</Text>
                                </Group>
                            )}
                            {storeLogoUrl && !uploadingLogo && (
                                <Group gap="sm" align="center">
                                    <Image src={storeLogoUrl} alt="Logo da loja" w={56} h={56} radius="md" fit="cover" />
                                    <ActionIcon
                                        variant="light"
                                        color="red"
                                        size="sm"
                                        aria-label="Remover logo"
                                        onClick={() => {
                                            setStoreLogoUrl('');
                                            setStoreLogoPublicId('');
                                        }}
                                    >
                                        <X size={14} />
                                    </ActionIcon>
                                </Group>
                            )}
                        </Stack>

                        {showBanner && (
                            <Stack gap="xs">
                                <FileInput
                                    label="Imagem do Banner Principal (Hero)"
                                    description="Se vazio, usa automaticamente a foto do item em destaque."
                                    placeholder={storeBannerImageUrl ? 'Trocar imagem do banner...' : 'Enviar foto destaque'}
                                    accept="image/png,image/jpeg,image/webp"
                                    leftSection={<Upload size={14} />}
                                    disabled={uploadingBanner}
                                    value={null}
                                    onChange={(file) => handleStoreAssetUpload(file, 'banner')}
                                />
                                {uploadingBanner && (
                                    <Group gap="xs">
                                        <Loader size="xs" />
                                        <Text size="xs" c="dimmed">Enviando imagem do banner...</Text>
                                    </Group>
                                )}
                                {storeBannerImageUrl && !uploadingBanner && (
                                    <Group gap="sm" align="center">
                                        <Image src={storeBannerImageUrl} alt="Banner da loja" w={96} h={56} radius="md" fit="cover" />
                                        <ActionIcon
                                            variant="light"
                                            color="red"
                                            size="sm"
                                            aria-label="Remover imagem do banner"
                                            onClick={() => {
                                                setStoreBannerImageUrl('');
                                                setStoreBannerImagePublicId('');
                                            }}
                                        >
                                            <X size={14} />
                                        </ActionIcon>
                                    </Group>
                                )}
                            </Stack>
                        )}
                    </SimpleGrid>

                    {showBanner && (
                        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                            <TextInput
                                label="Título do Banner Principal"
                                placeholder="Ex: A Vida é Mais Doce"
                                value={storeBannerTitle}
                                onChange={(e) => setStoreBannerTitle(e.currentTarget.value)}
                            />
                            <TextInput
                                label="Subtítulo do Banner Principal"
                                placeholder="Ex: Bolos & Doces artesanais"
                                value={storeBannerSubtitle}
                                onChange={(e) => setStoreBannerSubtitle(e.currentTarget.value)}
                            />
                        </SimpleGrid>
                    )}

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        <TextInput
                            label="Título da Faixa de Oferta Especial"
                            placeholder="Ex: Ganhe 15% OFF em doces"
                            description="Opcional — só aparece na vitrine se preenchido."
                            value={storePromoTitle}
                            onChange={(e) => setStorePromoTitle(e.currentTarget.value)}
                        />
                        <TextInput
                            label="Subtítulo / Detalhe da Oferta"
                            placeholder="Ex: Válido para encomendas esta semana"
                            value={storePromoSubtitle}
                            onChange={(e) => setStorePromoSubtitle(e.currentTarget.value)}
                        />
                    </SimpleGrid>
                </Stack>
            </Card>

            {/* BLOCO 3: Categorias Personalizadas do Cardápio */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                        <Group gap="xs" wrap="nowrap">
                            <FolderPlus size={18} color="#ea580c" />
                            <Box>
                                <Text fw={700} size="md">3. Categorias do Cardápio (Nome e Imagem)</Text>
                                <Text size="xs" c="dimmed">
                                    Crie categorias com foto para aparecer no filtro da vitrine e na lista ao cadastrar receitas. Categorias livres sem cadastro usam ícone padrão.
                                </Text>
                            </Box>
                        </Group>
                        <Button
                            size="xs"
                            color="emerald"
                            leftSection={<Plus size={14} />}
                            onClick={openCreateCategory}
                        >
                            Nova Categoria
                        </Button>
                    </Group>

                    {loadingCategories ? (
                        <Group gap="xs" py="sm">
                            <Loader size="xs" />
                            <Text size="xs" c="dimmed">Carregando categorias...</Text>
                        </Group>
                    ) : categories.length === 0 ? (
                        <Alert color="gray" variant="light">
                            Nenhuma categoria personalizada cadastrada ainda. Crie sua primeira categoria com foto para destacá-la na vitrine.
                        </Alert>
                    ) : (
                        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm">
                            {categories.map((cat) => (
                                <Card key={cat.id} withBorder radius="md" p="xs">
                                    <Group justify="space-between" wrap="nowrap" gap="xs">
                                        <Group gap="xs" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                                            {cat.imageUrl ? (
                                                <Image
                                                    src={cat.imageUrl}
                                                    alt={cat.name}
                                                    w={44}
                                                    h={44}
                                                    radius="md"
                                                    fit="cover"
                                                    style={{ flexShrink: 0 }}
                                                />
                                            ) : (
                                                <Center
                                                    style={{
                                                        width: 44,
                                                        height: 44,
                                                        borderRadius: 10,
                                                        backgroundColor: '#fef3c7',
                                                        color: '#b45309',
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    <Cake size={20} />
                                                </Center>
                                            )}
                                            <Box style={{ minWidth: 0 }}>
                                                <Text fw={700} size="sm" truncate>{cat.name}</Text>
                                                <Text size="11px" c="dimmed">
                                                    {cat.imageUrl ? 'Com imagem própria' : 'Ícone padrão'}
                                                </Text>
                                            </Box>
                                        </Group>
                                        <Group gap={4} wrap="nowrap">
                                            <ActionIcon
                                                variant="subtle"
                                                color="blue"
                                                size="sm"
                                                aria-label="Editar categoria"
                                                onClick={() => openEditCategory(cat)}
                                            >
                                                <Pencil size={14} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="subtle"
                                                color="red"
                                                size="sm"
                                                aria-label="Remover categoria"
                                                onClick={() => setDeletingCategoryId(cat.id)}
                                            >
                                                <Trash2 size={14} />
                                            </ActionIcon>
                                        </Group>
                                    </Group>
                                </Card>
                            ))}
                        </SimpleGrid>
                    )}
                </Stack>
            </Card>

            {/* BLOCO 4: Construtor de Campos da Sacola */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                        <Group gap="xs" wrap="nowrap">
                            <ListChecks size={18} color="#059669" />
                            <Box>
                                <Text fw={700} size="md">4. Campos do Formulário na Sacola (WhatsApp)</Text>
                                <Text size="xs" c="dimmed">
                                    Configure quais informações seu cliente preenche antes de enviar o pedido para o WhatsApp (ex.: entrega, data, tema, nome).
                                </Text>
                            </Box>
                        </Group>
                        <Group gap="xs">
                            <Button
                                size="xs"
                                variant="subtle"
                                color="gray"
                                leftSection={<RotateCcw size={13} />}
                                onClick={() => setCheckoutFields(DEFAULT_CHECKOUT_FIELDS)}
                            >
                                Restaurar padrão
                            </Button>
                            <Button
                                size="xs"
                                color="emerald"
                                leftSection={<Plus size={14} />}
                                disabled={checkoutFields.length >= 15}
                                onClick={openCreateField}
                            >
                                Adicionar Campo
                            </Button>
                        </Group>
                    </Group>

                    {checkoutFields.length === 0 ? (
                        <Alert color="gray" variant="light">
                            Nenhum campo configurado — na sacola será enviado apenas o resumo dos itens e valor total.
                        </Alert>
                    ) : (
                        <Stack gap="xs">
                            {checkoutFields.map((field, idx) => (
                                <Card key={`${field.id}-${idx}`} withBorder radius="md" p="sm">
                                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                                        <Box style={{ minWidth: 0, flex: 1 }}>
                                            <Group gap={6} wrap="wrap">
                                                <Text fw={700} size="sm">{field.label}</Text>
                                                <Badge size="xs" variant="light" color="blue">
                                                    {FIELD_TYPE_OPTIONS.find((t) => t.value === field.type)?.label || field.type}
                                                </Badge>
                                                {field.required && (
                                                    <Badge size="xs" variant="light" color="red">
                                                        Obrigatório
                                                    </Badge>
                                                )}
                                            </Group>
                                            {field.options && field.options.length > 0 && (
                                                <Text size="xs" c="dimmed" mt={2}>
                                                    Opções: {field.options.join(' · ')}
                                                </Text>
                                            )}
                                            {field.placeholder && (
                                                <Text size="xs" c="dimmed" mt={2}>
                                                    Exemplo: {field.placeholder}
                                                </Text>
                                            )}
                                        </Box>
                                        <Group gap={4} wrap="nowrap">
                                            <ActionIcon
                                                variant="subtle"
                                                color="gray"
                                                size="sm"
                                                disabled={idx === 0}
                                                aria-label="Subir campo"
                                                onClick={() => moveField(idx, -1)}
                                            >
                                                <ArrowUp size={14} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="subtle"
                                                color="gray"
                                                size="sm"
                                                disabled={idx === checkoutFields.length - 1}
                                                aria-label="Descer campo"
                                                onClick={() => moveField(idx, 1)}
                                            >
                                                <ArrowDown size={14} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="subtle"
                                                color="blue"
                                                size="sm"
                                                aria-label="Editar campo"
                                                onClick={() => openEditField(idx)}
                                            >
                                                <Pencil size={14} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="subtle"
                                                color="red"
                                                size="sm"
                                                aria-label="Remover campo"
                                                onClick={() => removeField(idx)}
                                            >
                                                <Trash2 size={14} />
                                            </ActionIcon>
                                        </Group>
                                    </Group>
                                </Card>
                            ))}
                        </Stack>
                    )}

                    <Group justify="flex-end" mt="xs">
                        <Button
                            color="emerald"
                            leftSection={<Sparkles size={16} />}
                            loading={savingStore}
                            disabled={uploadingLogo || uploadingBanner}
                            onClick={() => persistStoreSettings()}
                        >
                            Salvar Todas as Configurações da Vitrine
                        </Button>
                    </Group>
                </Stack>
            </Card>

            {/* Modal Criar / Editar Categoria */}
            <Modal
                opened={categoryModalOpen}
                onClose={() => setCategoryModalOpen(false)}
                title={editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
                centered
                size="sm"
            >
                <form onSubmit={handleSaveCategory}>
                    <Stack gap="sm">
                        <TextInput
                            label="Nome da Categoria"
                            placeholder="Ex: Bolos de Festa"
                            required
                            maxLength={60}
                            value={categoryName}
                            onChange={(e) => setCategoryName(e.currentTarget.value)}
                        />
                        <FileInput
                            label="Imagem da Categoria (opcional)"
                            placeholder={categoryImageUrl ? 'Trocar imagem...' : 'Enviar imagem (JPG, PNG, WEBP)'}
                            accept="image/png,image/jpeg,image/webp"
                            leftSection={<Upload size={14} />}
                            disabled={uploadingCategoryImage}
                            value={null}
                            onChange={handleCategoryImageUpload}
                        />
                        {uploadingCategoryImage && (
                            <Group gap="xs">
                                <Loader size="xs" />
                                <Text size="xs" c="dimmed">Enviando imagem...</Text>
                            </Group>
                        )}
                        {categoryImageUrl && !uploadingCategoryImage && (
                            <Group gap="sm" align="center">
                                <Image src={categoryImageUrl} alt="Prévia da categoria" w={64} h={64} radius="md" fit="cover" />
                                <Button
                                    size="compact-xs"
                                    color="red"
                                    variant="subtle"
                                    leftSection={<X size={12} />}
                                    onClick={() => {
                                        setCategoryImageUrl('');
                                        setCategoryImagePublicId('');
                                    }}
                                >
                                    Remover imagem
                                </Button>
                            </Group>
                        )}
                        <Group justify="flex-end" mt="sm">
                            <Button variant="default" onClick={() => setCategoryModalOpen(false)} disabled={savingCategory}>
                                Cancelar
                            </Button>
                            <Button type="submit" color="emerald" loading={savingCategory} disabled={uploadingCategoryImage}>
                                Salvar
                            </Button>
                        </Group>
                    </Stack>
                </form>
            </Modal>

            {/* Modal Criar / Editar Campo da Sacola */}
            <Modal
                opened={fieldModalOpen}
                onClose={() => setFieldModalOpen(false)}
                title={editingFieldIndex !== null ? 'Editar Campo da Sacola' : 'Novo Campo da Sacola'}
                centered
                size="md"
            >
                <Stack gap="sm">
                    <TextInput
                        label="Nome do Campo"
                        placeholder="Ex: Recebimento, Data da festa, Endereço..."
                        required
                        maxLength={80}
                        value={fieldLabel}
                        onChange={(e) => setFieldLabel(e.currentTarget.value)}
                    />

                    <ResponsiveSelect
                        label="Tipo do Campo"
                        modalTitle="Selecionar Tipo do Campo"
                        data={FIELD_TYPE_OPTIONS}
                        value={fieldType}
                        onChange={(val) => setFieldType((val as StoreCheckoutFieldType) || 'text')}
                    />

                    {OPTION_TYPES.has(fieldType) ? (
                        <Box>
                            <Text size="sm" fw={500} mb={4}>
                                Opções de escolha
                            </Text>
                            <Group gap="xs" mb="xs">
                                <TextInput
                                    placeholder="Ex: Retirada no local"
                                    style={{ flex: 1 }}
                                    value={newOptionText}
                                    onChange={(e) => setNewOptionText(e.currentTarget.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddFieldOption();
                                        }
                                    }}
                                />
                                <Button type="button" variant="light" color="emerald" onClick={handleAddFieldOption}>
                                    Adicionar
                                </Button>
                            </Group>
                            {fieldOptions.length > 0 && (
                                <Group gap={6} wrap="wrap">
                                    {fieldOptions.map((opt, i) => (
                                        <Badge
                                            key={`${opt}-${i}`}
                                            size="lg"
                                            variant="light"
                                            color="emerald"
                                            rightSection={
                                                <ActionIcon
                                                    size="xs"
                                                    variant="transparent"
                                                    color="red"
                                                    aria-label={`Remover ${opt}`}
                                                    onClick={() => setFieldOptions((prev) => prev.filter((_, idx) => idx !== i))}
                                                >
                                                    <X size={12} />
                                                </ActionIcon>
                                            }
                                        >
                                            {opt}
                                        </Badge>
                                    ))}
                                </Group>
                            )}
                        </Box>
                    ) : (
                        <TextInput
                            label="Texto de exemplo (placeholder)"
                            placeholder="Ex: Informe seu bairro e rua..."
                            value={fieldPlaceholder}
                            onChange={(e) => setFieldPlaceholder(e.currentTarget.value)}
                        />
                    )}

                    <Switch
                        label="Campo obrigatório"
                        description="Se ativado, o cliente precisa preencher antes de enviar o pedido."
                        checked={fieldRequired}
                        onChange={(e) => setFieldRequired(e.currentTarget.checked)}
                        color="emerald"
                    />

                    <Group justify="flex-end" mt="sm">
                        <Button variant="default" onClick={() => setFieldModalOpen(false)}>
                            Cancelar
                        </Button>
                        <Button color="emerald" onClick={handleSaveField}>
                            Confirmar Campo
                        </Button>
                    </Group>
                </Stack>
            </Modal>

            <ConfirmModal
                opened={deletingCategoryId !== null}
                onClose={() => setDeletingCategoryId(null)}
                onConfirm={handleDeleteCategory}
                loading={deletingCategory}
                title="Excluir categoria?"
                message="A categoria será removida da lista. Receitas já cadastradas mantêm seu texto normalmente."
                confirmLabel="Excluir"
            />
        </Stack>
    );
}

export default Storefront;
