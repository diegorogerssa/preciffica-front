import { useEffect, useMemo, useState } from 'react';
import {
    ActionIcon,
    Alert,
    Badge,
    Box,
    Button,
    Card,
    Center,
    ColorInput,
    Divider,
    FileInput,
    Group,
    Image,
    Loader,
    Modal,
    SegmentedControl,
    SimpleGrid,
    Stack,
    Switch,
    Tabs,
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
    ChefHat,
    Copy,
    Eye,
    ExternalLink,
    Flame,
    FolderPlus,
    ListChecks,
    Megaphone,
    MessageCircle,
    MessageCircleQuestion,
    Monitor,
    Palette,
    Pencil,
    Plus,
    RotateCcw,
    Share2,
    Smartphone,
    Sparkles,
    Store,
    Tag,
    Trash2,
    Upload,
    Wand2,
    X,
} from 'lucide-react';
import { useRegisterUnsavedChanges } from '../contexts/unsavedChangesDef';
import {
    api,
    type Recipe,
    type StoreBannerMode,
    type StoreCategory,
    type StoreCheckoutField,
    type StoreCheckoutFieldType,
    type StoreCustomColors,
} from '../services/api';
import { useAuth } from '../contexts/authContextDef';
import { getCategoryIconByKey } from '../constants/categoryIcons';
import {
    DEFAULT_CUSTOM_COLORS,
    STOREFRONT_THEMES,
    getContrastingTextColor,
    getStorefrontTheme,
} from '../constants/storefrontThemes';
import { extractPaletteFromImageUrl } from '../utils/logoPalette';
import { removeLightBackgroundFromPng } from '../utils/pngBackground';
import { buildBagWhatsAppMessage, buildSampleCheckoutValues } from '../utils/whatsappMessage';
import { formatCurrency } from '../utils/format';
import { CategoryFormModal } from '../components/CategoryFormModal';
import { CategoryIconPicker } from '../components/CategoryIconPicker';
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

const BANNER_MODE_OPTIONS: { value: StoreBannerMode; label: string }[] = [
    { value: 'custom', label: 'Banner personalizado (foto e texto)' },
    { value: 'recipe', label: 'Usar foto de uma receita cadastrada' },
    { value: 'featured-carousel', label: 'Banner rotativo dos Destaques' },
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

const COLOR_SWATCHES = [
    '#FCF9F0',
    '#FFFFFF',
    '#FAF5F0',
    '#141416',
    '#FACC15',
    '#EC4899',
    '#059669',
    '#D97706',
    '#7C3AED',
    '#EA580C',
    '#1C1917',
    '#F9FAFB',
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

    // Theme & custom colors
    const [storeTheme, setStoreTheme] = useState(user?.storeTheme || 'sweet-gold');
    const [storeCustomColors, setStoreCustomColors] = useState<StoreCustomColors>(
        user?.storeCustomColors || DEFAULT_CUSTOM_COLORS
    );
    const [extractingLogoColors, setExtractingLogoColors] = useState(false);

    // Visibility toggles, announcement bar, banner & WhatsApp greeting
    const [storeAnnouncementBar, setStoreAnnouncementBar] = useState(user?.storeAnnouncementBar || '');
    const [showBanner, setShowBanner] = useState(user?.showBanner ?? true);
    const [storeBannerMode, setStoreBannerMode] = useState<StoreBannerMode>(
        user?.storeBannerMode || 'custom'
    );
    const [storeBannerRecipeId, setStoreBannerRecipeId] = useState<number | null>(
        user?.storeBannerRecipeId ?? null
    );
    const [storeBannerTitle, setStoreBannerTitle] = useState(user?.storeBannerTitle || '');
    const [storeBannerSubtitle, setStoreBannerSubtitle] = useState(user?.storeBannerSubtitle || '');
    const [storeBannerImageUrl, setStoreBannerImageUrl] = useState(user?.storeBannerImageUrl || '');
    const [storeBannerImagePublicId, setStoreBannerImagePublicId] = useState(
        user?.storeBannerImagePublicId || ''
    );
    const [storePromoTitle, setStorePromoTitle] = useState(user?.storePromoTitle || '');
    const [storePromoSubtitle, setStorePromoSubtitle] = useState(user?.storePromoSubtitle || '');
    const [showFeaturedSection, setShowFeaturedSection] = useState(user?.showFeaturedSection ?? true);
    const [showBestSellerBadge, setShowBestSellerBadge] = useState(user?.showBestSellerBadge ?? true);
    const [showWeightAndYield, setShowWeightAndYield] = useState(user?.showWeightAndYield ?? true);
    const [showProductQuestionButton, setShowProductQuestionButton] = useState(
        user?.showProductQuestionButton ?? false
    );
    const [storeWhatsAppGreeting, setStoreWhatsAppGreeting] = useState(user?.storeWhatsAppGreeting || '');

    // Custom "Todos" icon
    const [storeAllCategoryImageUrl, setStoreAllCategoryImageUrl] = useState(
        user?.storeAllCategoryImageUrl || ''
    );
    const [storeAllCategoryImagePublicId, setStoreAllCategoryImagePublicId] = useState(
        user?.storeAllCategoryImagePublicId || ''
    );
    const [storeAllCategoryIconKey, setStoreAllCategoryIconKey] = useState(
        user?.storeAllCategoryIconKey || 'layout-grid'
    );
    const [allCategoryMode, setAllCategoryMode] = useState<'icon' | 'image'>(
        user?.storeAllCategoryImageUrl ? 'image' : 'icon'
    );
    const [uploadingAllCategory, setUploadingAllCategory] = useState(false);

    const [checkoutFields, setCheckoutFields] = useState<StoreCheckoutField[]>(
        user?.storeCheckoutFields && user.storeCheckoutFields.length > 0
            ? user.storeCheckoutFields
            : DEFAULT_CHECKOUT_FIELDS
    );

    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [uploadingBanner, setUploadingBanner] = useState(false);
    const [savingStore, setSavingStore] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);

    // Live preview controls
    const [previewViewport, setPreviewViewport] = useState<'mobile' | 'desktop'>('mobile');
    const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

    // Recipes list (for recipe-linked banner + live preview sample cards)
    const [recipes, setRecipes] = useState<Recipe[]>([]);

    // Categories CRUD state
    const [categories, setCategories] = useState<StoreCategory[]>([]);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [categoryModalOpen, setCategoryModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<StoreCategory | null>(null);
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

    const isStoreDirty = useMemo(() => {
        if (!user) return false;
        return (
            catalogEnabled !== (user.catalogEnabled ?? false) ||
            storeName !== (user.storeName || '') ||
            storeBio !== (user.storeBio || '') ||
            storeWhatsApp !== (user.storeWhatsApp || '') ||
            storeTheme !== (user.storeTheme || 'sweet-gold') ||
            storeAnnouncementBar !== (user.storeAnnouncementBar || '') ||
            storeBannerTitle !== (user.storeBannerTitle || '') ||
            storeBannerSubtitle !== (user.storeBannerSubtitle || '') ||
            storePromoTitle !== (user.storePromoTitle || '') ||
            storePromoSubtitle !== (user.storePromoSubtitle || '') ||
            storeWhatsAppGreeting !== (user.storeWhatsAppGreeting || '')
        );
    }, [
        user,
        catalogEnabled,
        storeName,
        storeBio,
        storeWhatsApp,
        storeTheme,
        storeAnnouncementBar,
        storeBannerTitle,
        storeBannerSubtitle,
        storePromoTitle,
        storePromoSubtitle,
        storeWhatsAppGreeting,
    ]);

    useRegisterUnsavedChanges('storefront-settings', isStoreDirty);

    useEffect(() => {
        if (user) {
            setCatalogEnabled(user.catalogEnabled ?? false);
            setStoreName(user.storeName || '');
            setStoreBio(user.storeBio || '');
            setStoreWhatsApp(user.storeWhatsApp || '');
            setStoreLogoUrl(user.storeLogoUrl || '');
            setStoreLogoPublicId(user.storeLogoPublicId || '');
            setStoreTheme(user.storeTheme || 'sweet-gold');
            setStoreCustomColors(user.storeCustomColors || DEFAULT_CUSTOM_COLORS);
            setStoreAllCategoryImageUrl(user.storeAllCategoryImageUrl || '');
            setStoreAllCategoryImagePublicId(user.storeAllCategoryImagePublicId || '');
            setStoreAllCategoryIconKey(user.storeAllCategoryIconKey || 'layout-grid');
            setAllCategoryMode(user.storeAllCategoryImageUrl ? 'image' : 'icon');
            setStoreAnnouncementBar(user.storeAnnouncementBar || '');
            setShowBanner(user.showBanner ?? true);
            setStoreBannerMode(user.storeBannerMode || 'custom');
            setStoreBannerRecipeId(user.storeBannerRecipeId ?? null);
            setStoreBannerTitle(user.storeBannerTitle || '');
            setStoreBannerSubtitle(user.storeBannerSubtitle || '');
            setStoreBannerImageUrl(user.storeBannerImageUrl || '');
            setStoreBannerImagePublicId(user.storeBannerImagePublicId || '');
            setStorePromoTitle(user.storePromoTitle || '');
            setStorePromoSubtitle(user.storePromoSubtitle || '');
            setShowFeaturedSection(user.showFeaturedSection ?? true);
            setShowBestSellerBadge(user.showBestSellerBadge ?? true);
            setShowWeightAndYield(user.showWeightAndYield ?? true);
            setShowProductQuestionButton(user.showProductQuestionButton ?? false);
            setStoreWhatsAppGreeting(user.storeWhatsAppGreeting || '');
            if (user.storeCheckoutFields) {
                setCheckoutFields(user.storeCheckoutFields);
            }
        }
    }, [user]);

    useEffect(() => {
        loadInitialData();
    }, []);

    const loadInitialData = async () => {
        setLoadingCategories(true);
        try {
            const [catRes, recRes] = await Promise.all([api.getCategories(), api.getRecipes()]);
            if (catRes.isSuccess && catRes.data) {
                setCategories(catRes.data);
            }
            if (recRes.isSuccess && recRes.data) {
                setRecipes(recRes.data);
            }
        } catch (err) {
            console.error('Error loading storefront data:', err);
        } finally {
            setLoadingCategories(false);
        }
    };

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
    const activeTheme = useMemo(
        () => getStorefrontTheme(storeTheme, storeCustomColors),
        [storeTheme, storeCustomColors]
    );

    const catalogRecipes = useMemo(
        () => recipes.filter((r) => r.showInCatalog !== false),
        [recipes]
    );

    const recipeSelectOptions = useMemo(
        () =>
            catalogRecipes.map((r) => ({
                value: String(r.id),
                label: r.category ? `${r.name} (${r.category})` : r.name,
            })),
        [catalogRecipes]
    );

    const whatsappSamplePreview = useMemo(() => {
        const effectiveStoreName = storeName.trim() || user?.displayName || user?.username || 'Sua Loja';
        const sampleItems =
            catalogRecipes.length > 0
                ? catalogRecipes.slice(0, 2).map((r, idx) => ({
                      name: r.name,
                      quantity: idx === 0 ? 1 : 2,
                      unitPrice: r.finalPrice || r.suggestedPrice || r.cost || 45,
                  }))
                : [
                      { name: 'Bolo Vulcão Ninho', quantity: 1, unitPrice: 89 },
                      { name: 'Caixa com 12 Brigadeiros', quantity: 2, unitPrice: 28 },
                  ];

        return buildBagWhatsAppMessage({
            storeName: effectiveStoreName,
            greeting: storeWhatsAppGreeting,
            items: sampleItems,
            fields: checkoutFields,
            values: buildSampleCheckoutValues(checkoutFields),
        });
    }, [storeName, user, catalogRecipes, storeWhatsAppGreeting, checkoutFields]);

    const handleSuggestPaletteFromLogo = async () => {
        if (!storeLogoUrl) {
            notifications.show({
                title: 'Envie uma logo primeiro',
                message: 'Suba a logo da loja acima para extrairmos as cores da sua marca.',
                color: 'yellow',
            });
            return;
        }
        setExtractingLogoColors(true);
        try {
            const suggested = await extractPaletteFromImageUrl(storeLogoUrl);
            setStoreCustomColors(suggested);
            setStoreTheme('custom');
            notifications.show({
                title: 'Paleta sugerida!',
                message: 'Extraímos as cores da sua logo. Você pode ajustar qualquer tom livremente.',
                color: 'emerald',
            });
        } catch (err) {
            notifications.show({
                title: 'Não foi possível extrair',
                message: err instanceof Error ? err.message : 'Ajuste as cores manualmente.',
                color: 'yellow',
            });
        } finally {
            setExtractingLogoColors(false);
        }
    };

    const handleStoreAssetUpload = async (file: File | null, target: 'logo' | 'banner') => {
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

    const handleAllCategoryImageUpload = async (file: File | null) => {
        if (!file) return;
        setUploadingAllCategory(true);
        try {
            const processed =
                file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')
                    ? await removeLightBackgroundFromPng(file)
                    : file;
            const res = await api.uploadCategoryImage(processed);
            if (res.isSuccess && res.data) {
                setStoreAllCategoryImageUrl(res.data.url);
                setStoreAllCategoryImagePublicId(res.data.publicId || '');
                setAllCategoryMode('image');
                notifications.show({
                    title: 'Ícone de "Todos" carregado',
                    message: 'Clique em "Salvar Vitrine" para aplicar na vitrine.',
                    color: 'emerald',
                });
            }
        } catch (err) {
            notifications.show({
                title: 'Erro no upload',
                message: err instanceof Error ? err.message : 'Não foi possível enviar o ícone.',
                color: 'red',
            });
        } finally {
            setUploadingAllCategory(false);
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
        if (storeBannerMode === 'recipe' && !storeBannerRecipeId) {
            notifications.show({
                title: 'Selecione uma receita para o banner',
                message: 'Escolha a receita na aba "Banner & Avisos" ou mude o modo do banner.',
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
                storeCustomColors: storeTheme === 'custom' ? storeCustomColors : user?.storeCustomColors || null,
                storeAllCategoryImageUrl:
                    allCategoryMode === 'image' && storeAllCategoryImageUrl.trim()
                        ? storeAllCategoryImageUrl.trim()
                        : null,
                storeAllCategoryImagePublicId:
                    allCategoryMode === 'image' && storeAllCategoryImageUrl.trim()
                        ? storeAllCategoryImagePublicId.trim() || null
                        : null,
                storeAllCategoryIconKey:
                    allCategoryMode === 'icon' ? storeAllCategoryIconKey || 'layout-grid' : null,
                storeAnnouncementBar: storeAnnouncementBar.trim() || null,
                storeBannerMode,
                storeBannerRecipeId: storeBannerMode === 'recipe' ? storeBannerRecipeId : null,
                showBanner,
                showFeaturedSection,
                showBestSellerBadge,
                showWeightAndYield,
                showProductQuestionButton,
                storeWhatsAppGreeting: storeWhatsAppGreeting.trim() || null,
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
        setCategoryModalOpen(true);
    };

    const openEditCategory = (cat: StoreCategory) => {
        setEditingCategory(cat);
        setCategoryModalOpen(true);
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
            } else {
                throw new Error(res.message || 'Não foi possível remover a categoria.');
            }
        } catch (err) {
            setDeletingCategoryId(null);
            notifications.show({
                title: 'Não foi possível excluir',
                message: err instanceof Error ? err.message : 'Erro ao remover categoria.',
                color: 'red',
                autoClose: 6000,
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
            placeholder: OPTION_TYPES.has(fieldType) ? null : fieldPlaceholder.trim() || null,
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

    const renderLivePreviewContent = () => {
        const previewStoreName = storeName.trim() || user?.displayName || user?.username || 'Sua Confeitaria';
        const linkedBannerRecipe =
            storeBannerMode === 'recipe' && storeBannerRecipeId
                ? catalogRecipes.find((r) => r.id === storeBannerRecipeId) || null
                : null;
        const featuredCandidate =
            catalogRecipes.find((r) => r.isFeatured && (r.imageUrl || (r.images?.length ?? 0) > 0)) ||
            catalogRecipes.find((r) => Boolean(r.imageUrl)) ||
            null;

        const previewBannerImage =
            storeBannerMode === 'recipe'
                ? linkedBannerRecipe?.imageUrl || storeBannerImageUrl
                : storeBannerMode === 'featured-carousel'
                    ? featuredCandidate?.imageUrl || storeBannerImageUrl
                    : storeBannerImageUrl || featuredCandidate?.imageUrl || '';

        const previewBannerTitle =
            storeBannerMode === 'recipe' && linkedBannerRecipe
                ? linkedBannerRecipe.name
                : storeBannerMode === 'featured-carousel' && featuredCandidate
                    ? featuredCandidate.name
                    : storeBannerTitle.trim() || 'A Vida é Mais Doce';

        const previewBannerSub =
            storeBannerMode === 'recipe' && linkedBannerRecipe
                ? linkedBannerRecipe.category || 'Destaque do Cardápio'
                : storeBannerMode === 'featured-carousel' && featuredCandidate
                    ? featuredCandidate.category || 'Destaque Rotativo'
                    : storeBannerSubtitle.trim() || 'Bolos & Doces artesanais';

        const previewCards =
            catalogRecipes.length > 0
                ? catalogRecipes.slice(0, 2)
                : ([
                      {
                          id: -1,
                          name: 'Bolo Trufado de Ninho',
                          category: 'Bolos',
                          finalPrice: 98,
                          finalWeight: 1450,
                          yield: 12,
                          cost: 32,
                      },
                      {
                          id: -2,
                          name: 'Caixa 12 Brigadeiros Gourmet',
                          category: 'Docinhos',
                          finalPrice: 36,
                          finalWeight: 320,
                          yield: 12,
                          cost: 12,
                      },
                  ] as Recipe[]);

        return (
            <Box
                mx="auto"
                style={{
                    width: '100%',
                    maxWidth: previewViewport === 'mobile' ? 320 : '100%',
                    borderRadius: 18,
                    overflow: 'hidden',
                    border: `2px solid ${activeTheme.cardBorder}`,
                    backgroundColor: activeTheme.pageBg,
                    color: activeTheme.text,
                    boxShadow: '0 10px 28px rgba(15, 23, 42, 0.08)',
                    transition: 'max-width 220ms ease',
                }}
            >
                {/* Mini Announcement Bar */}
                {storeAnnouncementBar.trim() && (
                    <Box
                        px="xs"
                        py={5}
                        style={{
                            backgroundColor: activeTheme.accent,
                            color: getContrastingTextColor(activeTheme.accent),
                            textAlign: 'center',
                        }}
                    >
                        <Text fz={10} fw={700} lineClamp={1}>
                            📢 {storeAnnouncementBar}
                        </Text>
                    </Box>
                )}

                <Stack gap={10} p="sm">
                    {/* Mini Header */}
                    <Group justify="space-between" wrap="nowrap" gap={8}>
                        <Group gap={8} wrap="nowrap" style={{ minWidth: 0 }}>
                            {storeLogoUrl ? (
                                <Image
                                    src={storeLogoUrl}
                                    alt={previewStoreName}
                                    w={30}
                                    h={30}
                                    radius="xl"
                                    fit="cover"
                                    style={{ border: `1.5px solid ${activeTheme.primary}` }}
                                />
                            ) : (
                                <Center
                                    style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: '50%',
                                        backgroundColor: activeTheme.accentSoft,
                                        color: activeTheme.accent,
                                        flexShrink: 0,
                                    }}
                                >
                                    <ChefHat size={15} />
                                </Center>
                            )}
                            <Box style={{ minWidth: 0 }}>
                                <Text fz={12} fw={800} c={activeTheme.text} truncate>
                                    {previewStoreName}
                                </Text>
                                <Text fz={9.5} c={activeTheme.muted} truncate>
                                    {storeBio.trim() || 'Feito artesanalmente'}
                                </Text>
                            </Box>
                        </Group>
                    </Group>

                    {/* Mini Hero Banner */}
                    {showBanner && (
                        <Box
                            style={{
                                position: 'relative',
                                minHeight: 112,
                                borderRadius: 14,
                                overflow: 'hidden',
                                background: activeTheme.heroBg,
                                border: `1px solid ${activeTheme.heroBorder}`,
                                display: 'flex',
                                alignItems: 'center',
                            }}
                        >
                            {previewBannerImage ? (
                                <Box
                                    style={{
                                        position: 'absolute',
                                        inset: 0,
                                        backgroundImage: `url(${previewBannerImage})`,
                                        backgroundSize: 'cover',
                                        backgroundPosition: 'center right',
                                    }}
                                />
                            ) : (
                                <Center style={{ position: 'absolute', right: 16, opacity: 0.2 }}>
                                    <Cake size={58} color={activeTheme.accent} />
                                </Center>
                            )}
                            <Box
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    background: `linear-gradient(95deg, rgba(${activeTheme.scrimColor}, 0.97) 0%, rgba(${activeTheme.scrimColor}, 0.88) 48%, rgba(${activeTheme.scrimColor}, 0.12) 100%)`,
                                }}
                            />
                            <Stack gap={2} p="xs" style={{ position: 'relative', zIndex: 1, maxWidth: '72%' }}>
                                <Text fz={9.5} fw={800} tt="uppercase" c={activeTheme.accent} lineClamp={1}>
                                    {previewBannerSub}
                                </Text>
                                <Text fz={14} fw={900} c={activeTheme.text} lh={1.1} lineClamp={2}>
                                    {previewBannerTitle}
                                </Text>
                                <Box mt={4}>
                                    <Badge
                                        size="xs"
                                        radius="xl"
                                        rightSection={<ArrowRight size={10} />}
                                        style={{
                                            backgroundColor: activeTheme.primary,
                                            color: activeTheme.primaryText,
                                            fontWeight: 800,
                                        }}
                                    >
                                        {storeBannerMode === 'custom' ? 'Pedir Agora' : 'Ver Produto'}
                                    </Badge>
                                </Box>
                            </Stack>
                        </Box>
                    )}

                    {/* Mini Categories Strip (Borderless!) */}
                    <Group gap={10} wrap="nowrap" style={{ overflowX: 'auto', paddingBottom: 2 }}>
                        {(() => {
                            const allIconOpt = getCategoryIconByKey(storeAllCategoryIconKey, 'layout-grid');
                            const AllIconComp = allIconOpt.icon;
                            return (
                                <Stack gap={2} align="center" style={{ minWidth: 46 }}>
                                    {allCategoryMode === 'image' && storeAllCategoryImageUrl ? (
                                        <img
                                            src={storeAllCategoryImageUrl}
                                            alt="Todos"
                                            style={{ width: 28, height: 28, objectFit: 'contain' }}
                                        />
                                    ) : (
                                        <AllIconComp size={22} color={activeTheme.accent} />
                                    )}
                                    <Text fz={9.5} fw={800} c={activeTheme.accent} lh={1.1}>
                                        Todos
                                    </Text>
                                    <Box style={{ width: 18, height: 2, borderRadius: 999, backgroundColor: activeTheme.accent }} />
                                </Stack>
                            );
                        })()}

                        {categories.slice(0, 3).map((cat) => {
                            const catIconOpt = getCategoryIconByKey(cat.iconKey, 'tag');
                            const CatIconComp = catIconOpt.icon;
                            return (
                                <Stack key={cat.id} gap={2} align="center" style={{ minWidth: 46, opacity: 0.85 }}>
                                    {cat.imageUrl ? (
                                        <img
                                            src={cat.imageUrl}
                                            alt={cat.name}
                                            style={{ width: 28, height: 28, objectFit: 'contain' }}
                                        />
                                    ) : (
                                        <CatIconComp size={22} color={catIconOpt.color} />
                                    )}
                                    <Text fz={9.5} fw={600} c={activeTheme.text} lh={1.1} lineClamp={1}>
                                        {cat.name}
                                    </Text>
                                </Stack>
                            );
                        })}
                    </Group>

                    {/* Mini Product Cards (2 cols) */}
                    <SimpleGrid cols={2} spacing={8}>
                        {previewCards.map((rec, idx) => {
                            const price = rec.finalPrice || rec.suggestedPrice || rec.cost || 0;
                            const coverUrl =
                                rec.imageUrl ||
                                (rec.images && rec.images.length > 0 ? rec.images[0].url : null);
                            return (
                                <Box
                                    key={rec.id}
                                    style={{
                                        borderRadius: 12,
                                        overflow: 'hidden',
                                        backgroundColor: activeTheme.cardBg,
                                        border: `1px solid ${activeTheme.cardBorder}`,
                                    }}
                                >
                                    <Box
                                        style={{
                                            position: 'relative',
                                            height: 68,
                                            backgroundColor: activeTheme.accentSoft,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        {coverUrl ? (
                                            <img
                                                src={coverUrl}
                                                alt={rec.name}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                            />
                                        ) : (
                                            <ChefHat size={20} color={activeTheme.muted} />
                                        )}
                                        {showBestSellerBadge && idx === 0 && (
                                            <Badge
                                                size="xs"
                                                radius="sm"
                                                leftSection={<Flame size={9} />}
                                                style={{
                                                    position: 'absolute',
                                                    top: 4,
                                                    left: 4,
                                                    backgroundColor: activeTheme.accent,
                                                    color: getContrastingTextColor(activeTheme.accent),
                                                    fontSize: 8,
                                                }}
                                            >
                                                Mais pedido
                                            </Badge>
                                        )}
                                    </Box>
                                    <Box p={7}>
                                        {rec.category && (
                                            <Text fz={8.5} fw={700} tt="uppercase" c={activeTheme.accent} truncate>
                                                {rec.category}
                                            </Text>
                                        )}
                                        <Text fz={11} fw={700} c={activeTheme.text} lineClamp={1}>
                                            {rec.name}
                                        </Text>
                                        {showWeightAndYield && (
                                            <Text fz={8.5} c={activeTheme.muted} truncate>
                                                {rec.finalWeight && rec.finalWeight >= 1000
                                                    ? `~${(rec.finalWeight / 1000).toFixed(1)} kg`
                                                    : `~${Math.round(rec.finalWeight || 350)} g`}
                                                {(rec.yield || 1) > 1 ? ` · Rende ${rec.yield}` : ''}
                                            </Text>
                                        )}
                                        <Group justify="space-between" align="center" mt={4} wrap="nowrap">
                                            <Text fz={11.5} fw={900} c={activeTheme.priceColor}>
                                                {formatCurrency(price)}
                                            </Text>
                                            <Group gap={4} wrap="nowrap">
                                                {showProductQuestionButton && storeWhatsApp.trim() && (
                                                    <Center
                                                        style={{
                                                            width: 20,
                                                            height: 20,
                                                            borderRadius: '50%',
                                                            backgroundColor: '#d1fae5',
                                                            color: '#059669',
                                                        }}
                                                    >
                                                        <MessageCircleQuestion size={11} />
                                                    </Center>
                                                )}
                                                <Center
                                                    style={{
                                                        width: 20,
                                                        height: 20,
                                                        borderRadius: '50%',
                                                        backgroundColor: activeTheme.primary,
                                                        color: activeTheme.primaryText,
                                                    }}
                                                >
                                                    <Plus size={11} />
                                                </Center>
                                            </Group>
                                        </Group>
                                    </Box>
                                </Box>
                            );
                        })}
                    </SimpleGrid>
                </Stack>
            </Box>
        );
    };

    return (
        <Stack gap="lg" maw={1220} pb="xl">
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Box>
                    <Title order={2}>Vitrine & Cardápio Online</Title>
                    <Text size="sm" c="dimmed">
                        Personalize cores, banner, categorias, sacola e acompanhe tudo na prévia em tempo real.
                    </Text>
                </Box>
                <Group gap="xs">
                    <Button
                        variant="light"
                        color="gray"
                        hiddenFrom="lg"
                        leftSection={<Eye size={16} />}
                        onClick={() => setMobilePreviewOpen(true)}
                    >
                        Prévia
                    </Button>
                    <Button
                        color="emerald"
                        leftSection={<Sparkles size={16} />}
                        loading={savingStore}
                        disabled={uploadingLogo || uploadingBanner || uploadingAllCategory}
                        onClick={() => persistStoreSettings()}
                    >
                        Salvar Vitrine
                    </Button>
                </Group>
            </Group>

            {user?.emailVerified === false && (
                <Alert color="yellow" variant="light" icon={<AlertTriangle size={16} />}>
                    Para publicar sua Vitrine Online, confirme primeiro seu endereço de e-mail usando o banner no topo da página.
                </Alert>
            )}

            <Box className="storefront-layout-grid">
                {/* Left Column: 5 Intuitive Sub-tabs */}
                <Card withBorder radius="md" p="md">
                    <Tabs defaultValue="visual" color="emerald" keepMounted={false}>
                        <Tabs.List mb="md" style={{ flexWrap: 'wrap', gap: 4 }}>
                            <Tabs.Tab value="visual" leftSection={<Palette size={15} />}>
                                Visual & Cores
                            </Tabs.Tab>
                            <Tabs.Tab value="banner" leftSection={<Megaphone size={15} />}>
                                Banner & Avisos
                            </Tabs.Tab>
                            <Tabs.Tab value="categories" leftSection={<FolderPlus size={15} />}>
                                Categorias
                            </Tabs.Tab>
                            <Tabs.Tab value="bag" leftSection={<ListChecks size={15} />}>
                                Sacola & Pedidos
                            </Tabs.Tab>
                            <Tabs.Tab value="share" leftSection={<Share2 size={15} />}>
                                Compartilhar
                            </Tabs.Tab>
                        </Tabs.List>

                        {/* TAB 1: Visual & Cores */}
                        <Tabs.Panel value="visual">
                            <Stack gap="md">
                                <Box>
                                    <Text fw={700} size="sm" mb={4}>
                                        Logo da Loja
                                    </Text>
                                    <Group align="center" wrap="wrap" gap="md">
                                        <FileInput
                                            placeholder={storeLogoUrl ? 'Trocar logo...' : 'Enviar logo (JPG, PNG, WEBP)'}
                                            accept="image/png,image/jpeg,image/webp"
                                            leftSection={<Upload size={14} />}
                                            disabled={uploadingLogo}
                                            value={null}
                                            onChange={(file) => handleStoreAssetUpload(file, 'logo')}
                                            style={{ flex: 1, minWidth: 210 }}
                                        />
                                        {uploadingLogo && <Loader size="xs" />}
                                        {storeLogoUrl && !uploadingLogo && (
                                            <Group gap="xs" align="center">
                                                <Image src={storeLogoUrl} alt="Logo" w={52} h={52} radius="md" fit="cover" />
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
                                    </Group>
                                </Box>

                                <Divider />

                                <Box>
                                    <Group justify="space-between" align="center" mb="xs" wrap="wrap" gap="xs">
                                        <Text size="sm" fw={700}>
                                            Paleta de Cores da Vitrine
                                        </Text>
                                        {storeLogoUrl && (
                                            <Button
                                                size="compact-xs"
                                                variant="light"
                                                color="violet"
                                                leftSection={<Wand2 size={13} />}
                                                loading={extractingLogoColors}
                                                onClick={handleSuggestPaletteFromLogo}
                                            >
                                                Sugerir paleta da minha logo
                                            </Button>
                                        )}
                                    </Group>

                                    <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
                                        {STOREFRONT_THEMES.map((theme) => {
                                            const selected = storeTheme === theme.id;
                                            return (
                                                <UnstyledButton
                                                    key={theme.id}
                                                    onClick={() => setStoreTheme(theme.id)}
                                                    style={{
                                                        padding: 10,
                                                        borderRadius: 12,
                                                        border: selected
                                                            ? `2px solid ${theme.accentBorder}`
                                                            : '1px solid #e2e8f0',
                                                        backgroundColor: selected ? '#f8fafc' : '#ffffff',
                                                    }}
                                                >
                                                    <Group justify="space-between" mb={6} wrap="nowrap">
                                                        <Group gap={4} wrap="nowrap">
                                                            <Box
                                                                style={{
                                                                    width: 15,
                                                                    height: 15,
                                                                    borderRadius: '50%',
                                                                    background: theme.pageBg,
                                                                    border: '1px solid #cbd5e1',
                                                                }}
                                                            />
                                                            <Box
                                                                style={{
                                                                    width: 15,
                                                                    height: 15,
                                                                    borderRadius: '50%',
                                                                    background: theme.primary,
                                                                }}
                                                            />
                                                            <Box
                                                                style={{
                                                                    width: 15,
                                                                    height: 15,
                                                                    borderRadius: '50%',
                                                                    background: theme.accent,
                                                                }}
                                                            />
                                                        </Group>
                                                        {selected && <Check size={14} color="#059669" />}
                                                    </Group>
                                                    <Text size="xs" fw={700} c="#0f172a" lh={1.2}>
                                                        {theme.name}
                                                    </Text>
                                                    <Text size="11px" c="dimmed" lineClamp={2}>
                                                        {theme.description}
                                                    </Text>
                                                </UnstyledButton>
                                            );
                                        })}

                                        {/* Custom Free Color Option */}
                                        <UnstyledButton
                                            onClick={() => setStoreTheme('custom')}
                                            style={{
                                                padding: 10,
                                                borderRadius: 12,
                                                border:
                                                    storeTheme === 'custom'
                                                        ? `2px solid ${storeCustomColors.accent}`
                                                        : '1px dashed #cbd5e1',
                                                backgroundColor: storeTheme === 'custom' ? '#f8fafc' : '#ffffff',
                                            }}
                                        >
                                            <Group justify="space-between" mb={6} wrap="nowrap">
                                                <Group gap={4} wrap="nowrap">
                                                    <Box
                                                        style={{
                                                            width: 15,
                                                            height: 15,
                                                            borderRadius: '50%',
                                                            background: storeCustomColors.pageBg,
                                                            border: '1px solid #cbd5e1',
                                                        }}
                                                    />
                                                    <Box
                                                        style={{
                                                            width: 15,
                                                            height: 15,
                                                            borderRadius: '50%',
                                                            background: storeCustomColors.primary,
                                                        }}
                                                    />
                                                    <Box
                                                        style={{
                                                            width: 15,
                                                            height: 15,
                                                            borderRadius: '50%',
                                                            background: storeCustomColors.accent,
                                                        }}
                                                    />
                                                </Group>
                                                {storeTheme === 'custom' && <Check size={14} color="#059669" />}
                                            </Group>
                                            <Text size="xs" fw={700} c="#0f172a" lh={1.2}>
                                                Personalizada (Livre)
                                            </Text>
                                            <Text size="11px" c="dimmed" lineClamp={1}>
                                                Escolha cada cor da sua marca
                                            </Text>
                                        </UnstyledButton>
                                    </SimpleGrid>

                                    {storeTheme === 'custom' && (
                                        <Card withBorder radius="md" p="sm" mt="sm" style={{ backgroundColor: '#f8fafc' }}>
                                            <Stack gap="xs">
                                                <Text size="xs" fw={700} c="dimmed">
                                                    CORES LIVRES DA VITRINE
                                                </Text>
                                                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                                                    <ColorInput
                                                        label="Fundo da página"
                                                        size="xs"
                                                        format="hex"
                                                        swatches={COLOR_SWATCHES}
                                                        value={storeCustomColors.pageBg}
                                                        onChange={(val) =>
                                                            setStoreCustomColors((prev) => ({ ...prev, pageBg: val }))
                                                        }
                                                    />
                                                    <ColorInput
                                                        label="Fundo dos cards"
                                                        size="xs"
                                                        format="hex"
                                                        swatches={COLOR_SWATCHES}
                                                        value={storeCustomColors.cardBg}
                                                        onChange={(val) =>
                                                            setStoreCustomColors((prev) => ({ ...prev, cardBg: val }))
                                                        }
                                                    />
                                                    <ColorInput
                                                        label="Cor principal (botões)"
                                                        size="xs"
                                                        format="hex"
                                                        swatches={COLOR_SWATCHES}
                                                        value={storeCustomColors.primary}
                                                        onChange={(val) =>
                                                            setStoreCustomColors((prev) => ({ ...prev, primary: val }))
                                                        }
                                                    />
                                                    <ColorInput
                                                        label="Cor de destaque (acentos)"
                                                        size="xs"
                                                        format="hex"
                                                        swatches={COLOR_SWATCHES}
                                                        value={storeCustomColors.accent}
                                                        onChange={(val) =>
                                                            setStoreCustomColors((prev) => ({ ...prev, accent: val }))
                                                        }
                                                    />
                                                    <ColorInput
                                                        label="Cor do texto"
                                                        size="xs"
                                                        format="hex"
                                                        swatches={COLOR_SWATCHES}
                                                        value={storeCustomColors.text}
                                                        onChange={(val) =>
                                                            setStoreCustomColors((prev) => ({ ...prev, text: val }))
                                                        }
                                                    />
                                                </SimpleGrid>
                                            </Stack>
                                        </Card>
                                    )}
                                </Box>

                                <Divider />

                                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                                    <Switch
                                        label='Selo automático "Mais pedido"'
                                        description="Exibe selo nos produtos mais vendidos automaticamente."
                                        checked={showBestSellerBadge}
                                        onChange={(e) => setShowBestSellerBadge(e.currentTarget.checked)}
                                        color="emerald"
                                    />
                                    <Switch
                                        label="Mostrar peso e rendimento"
                                        description="Mostra peso aproximado e porções já salvos na receita."
                                        checked={showWeightAndYield}
                                        onChange={(e) => setShowWeightAndYield(e.currentTarget.checked)}
                                        color="emerald"
                                    />
                                </SimpleGrid>
                            </Stack>
                        </Tabs.Panel>

                        {/* TAB 2: Banner & Avisos */}
                        <Tabs.Panel value="banner">
                            <Stack gap="md">
                                <TextInput
                                    label="Faixa de Aviso no Topo (Opcional)"
                                    placeholder="Ex: 🎂 Encomendas de Dia das Mães até sexta! · 🛵 Frete grátis acima de R$ 120"
                                    description="Aparece bem no topo da vitrine enquanto estiver preenchido."
                                    maxLength={180}
                                    value={storeAnnouncementBar}
                                    onChange={(e) => setStoreAnnouncementBar(e.currentTarget.value)}
                                    rightSection={
                                        storeAnnouncementBar ? (
                                            <ActionIcon
                                                size="xs"
                                                variant="subtle"
                                                color="gray"
                                                aria-label="Limpar aviso"
                                                onClick={() => setStoreAnnouncementBar('')}
                                            >
                                                <X size={12} />
                                            </ActionIcon>
                                        ) : null
                                    }
                                />

                                <Divider />

                                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                                    <Switch
                                        label="Exibir Banner Principal (Hero)"
                                        description="Destaque principal no topo da vitrine."
                                        checked={showBanner}
                                        onChange={(e) => setShowBanner(e.currentTarget.checked)}
                                        color="emerald"
                                    />
                                    <Switch
                                        label='Exibir "Mais Pedidos do Momento"'
                                        description="Seção automática com seus itens mais vendidos."
                                        checked={showFeaturedSection}
                                        onChange={(e) => setShowFeaturedSection(e.currentTarget.checked)}
                                        color="emerald"
                                    />
                                </SimpleGrid>

                                {showBanner && (
                                    <Card withBorder radius="md" p="sm" style={{ backgroundColor: '#fafaf9' }}>
                                        <Stack gap="sm">
                                            <ResponsiveSelect
                                                label="Origem do Banner Principal"
                                                modalTitle="Modo do Banner Principal"
                                                data={BANNER_MODE_OPTIONS}
                                                value={storeBannerMode}
                                                onChange={(val) =>
                                                    setStoreBannerMode((val as StoreBannerMode) || 'custom')
                                                }
                                            />

                                            {storeBannerMode === 'recipe' && (
                                                <>
                                                    <ResponsiveSelect
                                                        label="Escolher receita para o banner"
                                                        modalTitle="Selecionar Receita do Banner"
                                                        placeholder="Selecione uma receita publicada..."
                                                        data={recipeSelectOptions}
                                                        value={storeBannerRecipeId ? String(storeBannerRecipeId) : null}
                                                        onChange={(val) =>
                                                            setStoreBannerRecipeId(val ? Number(val) : null)
                                                        }
                                                    />
                                                    <Text size="xs" c="dimmed">
                                                        O banner usará a foto e o nome da receita escolhida. Ao clicar em "Ver Produto", o cliente abre os detalhes direto!
                                                    </Text>
                                                </>
                                            )}

                                            {storeBannerMode === 'featured-carousel' && (
                                                <Alert color="emerald" variant="light" icon={<Sparkles size={16} />}>
                                                    O banner gira automaticamente entre os produtos marcados como{' '}
                                                    <strong>Destaque na Vitrine</strong> nas receitas. Clicar no botão abre direto o produto exibido no slide!
                                                </Alert>
                                            )}

                                            {storeBannerMode === 'custom' && (
                                                <Stack gap="sm">
                                                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                                                        <TextInput
                                                            label="Título do Banner"
                                                            placeholder="Ex: A Vida é Mais Doce"
                                                            value={storeBannerTitle}
                                                            onChange={(e) => setStoreBannerTitle(e.currentTarget.value)}
                                                        />
                                                        <TextInput
                                                            label="Subtítulo do Banner"
                                                            placeholder="Ex: Bolos & Doces artesanais"
                                                            value={storeBannerSubtitle}
                                                            onChange={(e) => setStoreBannerSubtitle(e.currentTarget.value)}
                                                        />
                                                    </SimpleGrid>

                                                    <FileInput
                                                        label="Imagem do Banner Principal"
                                                        description="Se vazio, usa a foto de um item em destaque."
                                                        placeholder={
                                                            storeBannerImageUrl
                                                                ? 'Trocar imagem do banner...'
                                                                : 'Enviar foto destaque'
                                                        }
                                                        accept="image/png,image/jpeg,image/webp"
                                                        leftSection={<Upload size={14} />}
                                                        disabled={uploadingBanner}
                                                        value={null}
                                                        onChange={(file) => handleStoreAssetUpload(file, 'banner')}
                                                    />
                                                    {uploadingBanner && <Loader size="xs" />}
                                                    {storeBannerImageUrl && !uploadingBanner && (
                                                        <Group gap="sm" align="center">
                                                            <Image
                                                                src={storeBannerImageUrl}
                                                                alt="Banner"
                                                                w={104}
                                                                h={58}
                                                                radius="md"
                                                                fit="cover"
                                                            />
                                                            <Button
                                                                size="compact-xs"
                                                                variant="subtle"
                                                                color="red"
                                                                leftSection={<X size={12} />}
                                                                onClick={() => {
                                                                    setStoreBannerImageUrl('');
                                                                    setStoreBannerImagePublicId('');
                                                                }}
                                                            >
                                                                Remover foto
                                                            </Button>
                                                        </Group>
                                                    )}
                                                </Stack>
                                            )}
                                        </Stack>
                                    </Card>
                                )}

                                <Divider label="Faixa de Oferta Especial (opcional)" labelPosition="left" />

                                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                                    <TextInput
                                        label="Título da Oferta Especial"
                                        placeholder="Ex: Ganhe 15% OFF em doces"
                                        description="Só aparece na vitrine se preenchido."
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
                        </Tabs.Panel>

                        {/* TAB 3: Categorias */}
                        <Tabs.Panel value="categories">
                            <Stack gap="md">
                                <Alert color="blue" variant="light" icon={<Tag size={16} />}>
                                    Os ícones das categorias agora aparecem{' '}
                                    <strong>sem caixa ao redor</strong> na vitrine! Para um visual mais profissional, use imagens PNG com fundo transparente.
                                </Alert>

                                {/* Dedicated "Todos" Category Icon Customization */}
                                <Card withBorder radius="md" p="sm">
                                    <Stack gap="sm">
                                        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                                            <Group gap="sm" wrap="nowrap">
                                                <Center style={{ width: 48, height: 48, flexShrink: 0 }}>
                                                    {allCategoryMode === 'image' && storeAllCategoryImageUrl ? (
                                                        <img
                                                            src={storeAllCategoryImageUrl}
                                                            alt="Ícone Todos"
                                                            style={{ width: 44, height: 44, objectFit: 'contain' }}
                                                        />
                                                    ) : (
                                                        (() => {
                                                            const opt = getCategoryIconByKey(storeAllCategoryIconKey, 'layout-grid');
                                                            const IconComp = opt.icon;
                                                            return <IconComp size={28} color={opt.color} />;
                                                        })()
                                                    )}
                                                </Center>
                                                <Box>
                                                    <Text fw={700} size="sm">
                                                        Ícone da Categoria "Todos"
                                                    </Text>
                                                    <Text size="xs" c="dimmed">
                                                        Escolha um ícone do leque ou envie um PNG transparente.
                                                    </Text>
                                                </Box>
                                            </Group>
                                            <SegmentedControl
                                                size="xs"
                                                value={allCategoryMode}
                                                onChange={(v) => setAllCategoryMode((v as 'icon' | 'image') || 'icon')}
                                                data={[
                                                    { value: 'icon', label: 'Ícone' },
                                                    { value: 'image', label: 'PNG' },
                                                ]}
                                            />
                                        </Group>

                                        {allCategoryMode === 'icon' ? (
                                            <CategoryIconPicker
                                                value={storeAllCategoryIconKey}
                                                onChange={setStoreAllCategoryIconKey}
                                                compact
                                            />
                                        ) : (
                                            <Group gap="xs" wrap="wrap">
                                                <FileInput
                                                    size="xs"
                                                    style={{ flex: 1, minWidth: 180 }}
                                                    placeholder={storeAllCategoryImageUrl ? 'Trocar PNG...' : 'Enviar PNG sem fundo'}
                                                    accept="image/png,image/jpeg,image/webp"
                                                    leftSection={<Upload size={13} />}
                                                    disabled={uploadingAllCategory}
                                                    value={null}
                                                    onChange={handleAllCategoryImageUpload}
                                                />
                                                {uploadingAllCategory && <Loader size="xs" />}
                                                {storeAllCategoryImageUrl && !uploadingAllCategory && (
                                                    <Button
                                                        size="compact-xs"
                                                        variant="subtle"
                                                        color="red"
                                                        leftSection={<X size={12} />}
                                                        onClick={() => {
                                                            setStoreAllCategoryImageUrl('');
                                                            setStoreAllCategoryImagePublicId('');
                                                            setAllCategoryMode('icon');
                                                        }}
                                                    >
                                                        Remover PNG
                                                    </Button>
                                                )}
                                            </Group>
                                        )}
                                    </Stack>
                                </Card>

                                <Group justify="space-between" align="center">
                                    <Text fw={700} size="sm">
                                        Suas Categorias ({categories.length})
                                    </Text>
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
                                        Nenhuma categoria personalizada cadastrada ainda. Crie sua primeira categoria com ícone do leque ou imagem PNG!
                                    </Alert>
                                ) : (
                                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                                        {categories.map((cat) => {
                                            const iconOpt = getCategoryIconByKey(cat.iconKey, 'tag');
                                            const IconComp = iconOpt.icon;
                                            return (
                                                <Card key={cat.id} withBorder radius="md" p="xs">
                                                    <Group justify="space-between" wrap="nowrap" gap="xs">
                                                        <Group gap="xs" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                                                            <Center style={{ width: 44, height: 44, flexShrink: 0 }}>
                                                                {cat.imageUrl ? (
                                                                    <img
                                                                        src={cat.imageUrl}
                                                                        alt={cat.name}
                                                                        style={{ width: 42, height: 42, objectFit: 'contain' }}
                                                                    />
                                                                ) : (
                                                                    <IconComp size={24} color={iconOpt.color} />
                                                                )}
                                                            </Center>
                                                            <Box style={{ minWidth: 0 }}>
                                                                <Text fw={700} size="sm" truncate>
                                                                    {cat.name}
                                                                </Text>
                                                                <Text size="11px" c="dimmed">
                                                                    {cat.imageUrl ? 'Imagem PNG' : `Ícone: ${iconOpt.label}`}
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
                                            );
                                        })}
                                    </SimpleGrid>
                                )}
                            </Stack>
                        </Tabs.Panel>

                        {/* TAB 4: Sacola & Pedidos */}
                        <Tabs.Panel value="bag">
                            <Stack gap="md">
                                <TextInput
                                    label="Frase de Saudação Inicial no WhatsApp (opcional)"
                                    placeholder={`Ex: Olá, *${storeName.trim() || 'Minha Confeitaria'}*! 🍰 Quero fazer meu pedido:`}
                                    description="Se vazio, usa a saudação padrão com o nome da loja."
                                    maxLength={240}
                                    value={storeWhatsAppGreeting}
                                    onChange={(e) => setStoreWhatsAppGreeting(e.currentTarget.value)}
                                />

                                <Switch
                                    color="emerald"
                                    label='Exibir botão "Tirar dúvida no WhatsApp" nos produtos'
                                    description="Mostra um segundo botão de WhatsApp nos itens para o cliente perguntar sobre o produto sem preencher pedido."
                                    checked={showProductQuestionButton}
                                    onChange={(e) => setShowProductQuestionButton(e.currentTarget.checked)}
                                />

                                <Divider />

                                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                                    <Box>
                                        <Text fw={700} size="sm">
                                            Campos do Formulário da Sacola
                                        </Text>
                                        <Text size="xs" c="dimmed">
                                            O cliente preenche antes de enviar o pedido.
                                        </Text>
                                    </Box>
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
                                        Nenhum campo configurado — será enviado apenas o resumo dos itens e valor total.
                                    </Alert>
                                ) : (
                                    <Stack gap="xs">
                                        {checkoutFields.map((field, idx) => (
                                            <Card key={`${field.id}-${idx}`} withBorder radius="md" p="xs">
                                                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                                                    <Box style={{ minWidth: 0, flex: 1 }}>
                                                        <Group gap={6} wrap="wrap">
                                                            <Text fw={700} size="sm">
                                                                {field.label}
                                                            </Text>
                                                            <Badge size="xs" variant="light" color="blue">
                                                                {FIELD_TYPE_OPTIONS.find((t) => t.value === field.type)
                                                                    ?.label || field.type}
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

                                {/* Real-time WhatsApp Bubble Preview */}
                                <Box>
                                    <Group gap={6} mb={6}>
                                        <MessageCircle size={15} color="#059669" />
                                        <Text size="xs" fw={700} c="dimmed">
                                            PRÉVIA DE COMO O PEDIDO CHEGA NO SEU WHATSAPP
                                        </Text>
                                    </Group>
                                    <Box
                                        p="md"
                                        style={{
                                            borderRadius: 14,
                                            backgroundColor: '#EFEAE2',
                                            border: '1px solid #E2DDD4',
                                        }}
                                    >
                                        <Box
                                            p="sm"
                                            maw={440}
                                            style={{
                                                backgroundColor: '#D9FDD3',
                                                color: '#111B21',
                                                borderRadius: '12px 12px 12px 2px',
                                                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.12)',
                                                fontSize: 12.5,
                                                lineHeight: 1.45,
                                                whiteSpace: 'pre-wrap',
                                                fontFamily:
                                                    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                                            }}
                                        >
                                            {whatsappSamplePreview}
                                        </Box>
                                    </Box>
                                </Box>
                            </Stack>
                        </Tabs.Panel>

                        {/* TAB 5: Compartilhar */}
                        <Tabs.Panel value="share">
                            <Stack gap="md">
                                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                                    <Group gap="xs">
                                        <Store size={18} color="#059669" />
                                        <Text fw={700} size="sm">
                                            Publicação & Dados de Contato
                                        </Text>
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

                                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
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
                                                <Text size="xs" fw={700} c="dimmed">
                                                    LINK DA SUA VITRINE
                                                </Text>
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
                        </Tabs.Panel>
                    </Tabs>

                    <Divider my="md" />
                    <Group justify="flex-end">
                        <Button
                            color="emerald"
                            leftSection={<Sparkles size={16} />}
                            loading={savingStore}
                            disabled={uploadingLogo || uploadingBanner || uploadingAllCategory}
                            onClick={() => persistStoreSettings()}
                        >
                            Salvar Alterações da Vitrine
                        </Button>
                    </Group>
                </Card>

                {/* Right Column (Desktop Sticky Live Mini-Preview) */}
                <Box visibleFrom="lg" style={{ position: 'sticky', top: 20 }}>
                    <Card withBorder radius="md" p="md">
                        <Stack gap="sm">
                            <Group justify="space-between" align="center">
                                <Group gap={6}>
                                    <Eye size={16} color="#059669" />
                                    <Text fw={700} size="sm">
                                        Prévia ao Vivo
                                    </Text>
                                </Group>
                                <SegmentedControl
                                    size="xs"
                                    value={previewViewport}
                                    onChange={(val) => setPreviewViewport(val as 'mobile' | 'desktop')}
                                    data={[
                                        {
                                            value: 'mobile',
                                            label: (
                                                <Group gap={4} wrap="nowrap">
                                                    <Smartphone size={13} />
                                                    <span>Celular</span>
                                                </Group>
                                            ),
                                        },
                                        {
                                            value: 'desktop',
                                            label: (
                                                <Group gap={4} wrap="nowrap">
                                                    <Monitor size={13} />
                                                    <span>Desktop</span>
                                                </Group>
                                            ),
                                        },
                                    ]}
                                />
                            </Group>

                            {renderLivePreviewContent()}
                        </Stack>
                    </Card>
                </Box>
            </Box>

            {/* Mobile Live Preview Modal */}
            <Modal
                opened={mobilePreviewOpen}
                onClose={() => setMobilePreviewOpen(false)}
                title="Prévia da Vitrine"
                centered
                size="md"
            >
                <Stack gap="sm">
                    <SegmentedControl
                        size="xs"
                        fullWidth
                        value={previewViewport}
                        onChange={(val) => setPreviewViewport(val as 'mobile' | 'desktop')}
                        data={[
                            { value: 'mobile', label: 'Celular' },
                            { value: 'desktop', label: 'Desktop' },
                        ]}
                    />
                    {renderLivePreviewContent()}
                </Stack>
            </Modal>

            {/* Modal Criar / Editar Categoria */}
            <CategoryFormModal
                opened={categoryModalOpen}
                onClose={() => setCategoryModalOpen(false)}
                editingCategory={editingCategory}
                nextSortOrder={categories.length}
                onSaved={() => {
                    loadCategories();
                }}
            />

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
