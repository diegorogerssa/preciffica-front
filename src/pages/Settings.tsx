import { useState, useEffect } from 'react';
import {
    Card, NumberInput, Button, Group, Stack, Text, Title, Box, SimpleGrid,
    Alert, Badge, Loader, Switch, TextInput, Textarea, Divider, FileInput, Image, ActionIcon
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    Save, TrendingUp, AlertTriangle, RefreshCw, Sliders, Store,
    Copy, ExternalLink, Check, Sparkles, Upload, X
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/authContextDef';
import { toNumeric, DECIMAL_SEPARATORS } from '../utils/format';

function Settings() {
    const { user, updateUserState } = useAuth();
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    // Financial settings
    const [initialSettings, setInitialSettings] = useState({
        defaultProfitPercentage: 100,
        defaultYield: 1,
        defaultCardFeePercentage: 2,
        defaultPlatformFeePercentage: 12,
        companyProfitPercentage: 10,
        salaryProfitPercentage: 90,
        autoRecalculateRecipeCost: false,
    });
    const [defaultProfit, setDefaultProfit] = useState<number | string>(100);
    const [defaultYield, setDefaultYield] = useState<number | string>(1);
    const [defaultCardFee, setDefaultCardFee] = useState<number | string>(2);
    const [defaultPlatformFee, setDefaultPlatformFee] = useState<number | string>(12);
    const [companyProfit, setCompanyProfit] = useState<number | string>(10);
    const [salaryProfit, setSalaryProfit] = useState<number | string>(90);
    const [autoRecalc, setAutoRecalc] = useState(false);

    // Storefront / Public Catalog settings
    const [catalogEnabled, setCatalogEnabled] = useState(user?.catalogEnabled ?? false);
    const [storeName, setStoreName] = useState(user?.storeName || '');
    const [storeBio, setStoreBio] = useState(user?.storeBio || '');
    const [storeWhatsApp, setStoreWhatsApp] = useState(user?.storeWhatsApp || '');
    const [storeLogoUrl, setStoreLogoUrl] = useState(user?.storeLogoUrl || '');
    const [storeLogoPublicId, setStoreLogoPublicId] = useState(user?.storeLogoPublicId || '');
    const [storeBannerTitle, setStoreBannerTitle] = useState(user?.storeBannerTitle || '');
    const [storeBannerSubtitle, setStoreBannerSubtitle] = useState(user?.storeBannerSubtitle || '');
    const [storeBannerImageUrl, setStoreBannerImageUrl] = useState(user?.storeBannerImageUrl || '');
    const [storeBannerImagePublicId, setStoreBannerImagePublicId] = useState(user?.storeBannerImagePublicId || '');
    const [storePromoTitle, setStorePromoTitle] = useState(user?.storePromoTitle || '');
    const [storePromoSubtitle, setStorePromoSubtitle] = useState(user?.storePromoSubtitle || '');
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [uploadingBanner, setUploadingBanner] = useState(false);
    const [savingStore, setSavingStore] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);

    useEffect(() => {
        if (user) {
            setCatalogEnabled(user.catalogEnabled ?? false);
            setStoreName(user.storeName || '');
            setStoreBio(user.storeBio || '');
            setStoreWhatsApp(user.storeWhatsApp || '');
            setStoreLogoUrl(user.storeLogoUrl || '');
            setStoreLogoPublicId(user.storeLogoPublicId || '');
            setStoreBannerTitle(user.storeBannerTitle || '');
            setStoreBannerSubtitle(user.storeBannerSubtitle || '');
            setStoreBannerImageUrl(user.storeBannerImageUrl || '');
            setStoreBannerImagePublicId(user.storeBannerImagePublicId || '');
            setStorePromoTitle(user.storePromoTitle || '');
            setStorePromoSubtitle(user.storePromoSubtitle || '');
        }
    }, [user]);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const response = await api.getSettings();
            if (response.isSuccess && response.data) {
                const loaded = {
                    defaultProfitPercentage: response.data.defaultProfitPercentage ?? 100,
                    defaultYield: response.data.defaultYield && response.data.defaultYield > 0 ? response.data.defaultYield : 1,
                    defaultCardFeePercentage: response.data.defaultCardFeePercentage ?? 2,
                    defaultPlatformFeePercentage: response.data.defaultPlatformFeePercentage ?? 12,
                    companyProfitPercentage: response.data.companyProfitPercentage,
                    salaryProfitPercentage: response.data.salaryProfitPercentage,
                    autoRecalculateRecipeCost: response.data.autoRecalculateRecipeCost ?? false,
                };
                setInitialSettings(loaded);
                setDefaultProfit(loaded.defaultProfitPercentage);
                setDefaultYield(loaded.defaultYield);
                setDefaultCardFee(loaded.defaultCardFeePercentage);
                setDefaultPlatformFee(loaded.defaultPlatformFeePercentage);
                setCompanyProfit(loaded.companyProfitPercentage);
                setSalaryProfit(loaded.salaryProfitPercentage);
                setAutoRecalc(loaded.autoRecalculateRecipeCost);
            }
        } catch (error) {
            console.error('Error loading settings:', error);
            setLoadError('Não foi possível carregar as configurações.');
        } finally {
            setLoading(false);
        }
    };

    const defaultProfitNum = toNumeric(defaultProfit);
    const defaultYieldNum = Math.max(1, toNumeric(defaultYield) || 1);
    const defaultCardFeeNum = toNumeric(defaultCardFee);
    const defaultPlatformFeeNum = toNumeric(defaultPlatformFee);
    const companyNum = toNumeric(companyProfit);
    const salaryNum = toNumeric(salaryProfit);
    const totalSplit = Number((companyNum + salaryNum).toFixed(2));
    const isSplitValid = Math.abs(totalSplit - 100) < 0.01;
    const areFeesValid = defaultCardFeeNum >= 0 && defaultCardFeeNum < 100 && defaultPlatformFeeNum >= 0 && defaultPlatformFeeNum < 100;

    const isDirty =
        defaultProfitNum !== initialSettings.defaultProfitPercentage ||
        defaultYieldNum !== initialSettings.defaultYield ||
        defaultCardFeeNum !== initialSettings.defaultCardFeePercentage ||
        defaultPlatformFeeNum !== initialSettings.defaultPlatformFeePercentage ||
        companyNum !== initialSettings.companyProfitPercentage ||
        salaryNum !== initialSettings.salaryProfitPercentage;

    const catalogUrl = user ? `${window.location.origin}/cardapio/${user.username}` : '';

    const handleSave = async () => {
        if (!isSplitValid) {
            notifications.show({
                title: 'Divisão de lucro inválida',
                message: 'A soma de Lucro Empresa (%) e Lucro Salário (%) deve ser exatamente 100%.',
                color: 'red',
            });
            return;
        }
        if (!areFeesValid) {
            notifications.show({
                title: 'Taxas inválidas',
                message: 'As taxas padrão de cartão e plataforma devem estar entre 0% e 99,99%.',
                color: 'red',
            });
            return;
        }
        setSaving(true);
        const payload = {
            defaultProfitPercentage: defaultProfitNum,
            defaultYield: defaultYieldNum,
            defaultCardFeePercentage: defaultCardFeeNum,
            defaultPlatformFeePercentage: defaultPlatformFeeNum,
            companyProfitPercentage: companyNum,
            salaryProfitPercentage: salaryNum,
            autoRecalculateRecipeCost: autoRecalc,
        };
        try {
            const response = await api.updateSettings(payload);
            if (response.isSuccess) {
                setInitialSettings(payload);
                notifications.show({ title: 'Sucesso', message: 'Configurações financeiras salvas!', color: 'emerald' });
            } else {
                notifications.show({
                    title: 'Erro',
                    message: response.message || 'Erro ao salvar configurações.',
                    color: 'red',
                });
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao salvar configurações.', color: 'red' });
        } finally {
            setSaving(false);
        }
    };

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
                    message: 'Clique em "Salvar Vitrine Online" para aplicar as alterações.',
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

    const handleSaveStoreProfile = async () => {
        if (catalogEnabled && user?.emailVerified === false) {
            notifications.show({
                title: 'Confirme seu e-mail',
                message: 'Confirme seu e-mail no banner superior antes de ativar sua Vitrine Online.',
                color: 'yellow',
            });
            return;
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
            });
            if (res.isSuccess && res.data) {
                updateUserState(res.data);
                notifications.show({
                    title: 'Vitrine atualizada',
                    message: catalogEnabled
                        ? 'Sua Vitrine Online está ativa e pronta para compartilhar!'
                        : 'Configurações da vitrine salvas (vitrine desativada).',
                    color: 'emerald',
                });
            } else {
                notifications.show({
                    title: 'Atenção',
                    message: res.message || 'Não foi possível salvar a vitrine.',
                    color: 'red',
                });
            }
        } catch (err) {
            notifications.show({
                title: 'Erro',
                message: err instanceof Error ? err.message : 'Erro ao salvar configurações da vitrine.',
                color: 'red',
            });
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

    if (loading) {
        return (
            <Stack align="center" justify="center" py="xl" gap="xs">
                <Loader color="emerald" size="md" />
                <Text size="sm" c="dimmed">Carregando configurações...</Text>
            </Stack>
        );
    }

    if (loadError) {
        return (
            <Alert color="red" title="Erro ao carregar" icon={<AlertTriangle size={18} />}>
                <Stack gap="sm">
                    <Text size="sm">{loadError}</Text>
                    <Button
                        size="xs"
                        variant="light"
                        color="red"
                        w="fit-content"
                        leftSection={<RefreshCw size={14} />}
                        onClick={loadSettings}
                    >
                        Tentar novamente
                    </Button>
                </Stack>
            </Alert>
        );
    }

    return (
        <Stack gap="lg" maw={920} className={isDirty ? 'has-sticky-form-bar' : undefined}>
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Box>
                    <Title order={2}>Configurações</Title>
                    <Text size="sm" c="dimmed">
                        Gerencie a divisão global do lucro, valores padrão para novas receitas e sua Vitrine Online.
                    </Text>
                </Box>
                {isDirty && (
                    <Badge color="yellow" variant="light">
                        Alterações financeiras não salvas
                    </Badge>
                )}
            </Group>

            {/* BLOCO 1: Regra Global — Divisão do Lucro */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
                        <Group gap="xs" wrap="nowrap">
                            <TrendingUp size={18} color="#059669" />
                            <Box>
                                <Text fw={700} size="md">1. Divisão Global do Lucro Líquido</Text>
                                <Text size="xs" c="dimmed">
                                    Regra global: define como o lucro líquido será repartido e se aplica imediatamente a <strong>todas as receitas e novos pedidos</strong>.
                                </Text>
                            </Box>
                        </Group>
                        <Badge color="emerald" variant="light" size="sm">
                            Global (soma 100%)
                        </Badge>
                    </Group>

                    {!isSplitValid && (
                        <Alert color="red" icon={<AlertTriangle size={16} />} title="Divisão de lucro inválida">
                            A soma de Lucro Empresa ({companyNum}%) + Lucro Salário ({salaryNum}%) está em <strong>{totalSplit}%</strong>. Ela deve somar exatamente <strong>100%</strong> (ex.: 10% Empresa e 90% Salário).
                        </Alert>
                    )}

                    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
                        <Stack gap="md">
                            <NumberInput
                                label="Lucro da Empresa (%)"
                                description="Fatia destinada a reinvestimento e fundo de reserva."
                                placeholder="10"
                                min={0}
                                max={100}
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                inputMode="decimal"
                                value={companyProfit}
                                onChange={setCompanyProfit}
                            />
                            <NumberInput
                                label="Lucro Salário (Pró-labore) (%)"
                                description="Fatia destinada à sua remuneração."
                                placeholder="90"
                                min={0}
                                max={100}
                                decimalSeparator=","
                                allowedDecimalSeparators={DECIMAL_SEPARATORS}
                                inputMode="decimal"
                                value={salaryProfit}
                                onChange={setSalaryProfit}
                            />
                            <Box className="info-box-green">
                                Divisão Total: {totalSplit}% {isSplitValid ? '(Válido)' : '(precisa ser 100%)'}
                            </Box>
                        </Stack>

                        <Card withBorder radius="md" p="md" bg="#f8fafc">
                            <Text fw={700} size="sm" mb="xs">Como o cálculo funciona:</Text>
                            <Stack gap={6} c="dimmed" fz="xs">
                                <Text size="xs">• <strong>Custo com Impostos</strong> = Custo Insumos × (1 + Custos Fixos e Variáveis%).</Text>
                                <Text size="xs">• <strong>Valor Base</strong> = Custo com Impostos × (1 + Lucro Geral%) ÷ Rendimento.</Text>
                                <Text size="xs">• <strong>Venda Direta</strong> = Valor Base ÷ (1 − Taxa Cartão%).</Text>
                                <Text size="xs">• <strong>Plataforma / iFood</strong> = Valor Base ÷ (1 − Taxa Plataforma%).</Text>
                                <Text size="xs">• <strong>Divisão do Lucro</strong>: o lucro líquido obtido é repartido entre Empresa ({companyNum}%) e Salário ({salaryNum}%).</Text>
                            </Stack>
                        </Card>
                    </SimpleGrid>
                </Stack>
            </Card>

            {/* BLOCO 2: Valores Padrão para Novas Receitas */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
                        <Group gap="xs" wrap="nowrap">
                            <Sliders size={18} color="#2563eb" />
                            <Box>
                                <Text fw={700} size="md">2. Valores Padrão para Novas Receitas</Text>
                                <Text size="xs" c="dimmed">
                                    Apenas <strong>pré-preenchimento inicial</strong> ao clicar em &quot;Nova Receita&quot; (você pode ajustar em cada receita e <strong>não altera receitas já salvas</strong>).
                                </Text>
                            </Box>
                        </Group>
                        <Badge color="blue" variant="light" size="sm">
                            Pré-preenchimento inicial
                        </Badge>
                    </Group>

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        <NumberInput
                            label="Lucro Geral Padrão (%)"
                            description="Markup sobre custo com impostos (ex.: 100% dobra o custo)."
                            placeholder="100"
                            min={0}
                            decimalSeparator=","
                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                            inputMode="decimal"
                            value={defaultProfit}
                            onChange={setDefaultProfit}
                        />
                        <NumberInput
                            label="Rendimento Padrão (unid./porções)"
                            description="Quantidade padrão produzida pela receita (ex.: 1 bolo)."
                            placeholder="1"
                            min={1}
                            allowDecimal={false}
                            inputMode="numeric"
                            value={defaultYield}
                            onChange={setDefaultYield}
                        />
                        <NumberInput
                            label="Taxa Cartão Prevista Padrão (%)"
                            description="Taxa média da maquininha para venda direta."
                            placeholder="2"
                            min={0}
                            max={99.99}
                            decimalSeparator=","
                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                            inputMode="decimal"
                            value={defaultCardFee}
                            onChange={setDefaultCardFee}
                        />
                        <NumberInput
                            label="Taxa Plataforma / iFood Padrão (%)"
                            description="Comissão padrão cobrada por apps de delivery."
                            placeholder="12"
                            min={0}
                            max={99.99}
                            decimalSeparator=","
                            allowedDecimalSeparators={DECIMAL_SEPARATORS}
                            inputMode="decimal"
                            value={defaultPlatformFee}
                            onChange={setDefaultPlatformFee}
                        />
                    </SimpleGrid>

                    <Group justify="flex-end" visibleFrom="md" mt="xs">
                        <Button
                            leftSection={<Save size={16} />}
                            onClick={handleSave}
                            loading={saving}
                            disabled={!isSplitValid || !areFeesValid}
                        >
                            Salvar Configurações Financeiras
                        </Button>
                    </Group>
                </Stack>
            </Card>

            {/* BLOCO 3: Vitrine / Cardápio Online */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
                        <Group gap="xs" wrap="nowrap">
                            <Store size={18} color="#d97706" />
                            <Box>
                                <Text fw={700} size="md">3. Vitrine / Cardápio Online</Text>
                                <Text size="xs" c="dimmed">
                                    Compartilhe um cardápio público atraente com seus clientes no WhatsApp e Instagram (somente preço final e fotos — nunca expõe custos ou lucros).
                                </Text>
                            </Box>
                        </Group>
                        <Badge color={catalogEnabled ? 'emerald' : 'gray'} variant="light" size="sm">
                            {catalogEnabled ? 'Vitrine Ativa' : 'Vitrine Desativada'}
                        </Badge>
                    </Group>

                    {user?.emailVerified === false && (
                        <Alert color="yellow" variant="light" icon={<AlertTriangle size={16} />}>
                            Para publicar sua Vitrine Online, confirme primeiro seu endereço de e-mail usando o banner no topo da página.
                        </Alert>
                    )}

                    <Switch
                        label="Habilitar Vitrine / Cardápio Online público"
                        description="Você pode ativar ou desativar a qualquer momento, e escolher em cada receita quais produtos aparecem."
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
                            description="Apenas números com DDD (opcionalmente 55 na frente)."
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

                    <Divider label="Personalização Visual (opcional)" labelPosition="left" />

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
                    </SimpleGrid>

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        <TextInput
                            label="Título do Banner Principal"
                            placeholder="Ex: A Vida é Mais Doce"
                            description="Opcional — se vazio, usa um título acolhedor padrão."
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

                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        <TextInput
                            label="Título da Faixa de Oferta Especial"
                            placeholder="Ex: Ganhe 15% OFF em doces"
                            description="Opcional — a faixa amarela só aparece na vitrine se este campo for preenchido."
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

                    <Group justify="flex-end">
                        <Button
                            color="emerald"
                            variant="filled"
                            leftSection={<Sparkles size={16} />}
                            loading={savingStore}
                            disabled={uploadingLogo || uploadingBanner}
                            onClick={handleSaveStoreProfile}
                        >
                            Salvar Vitrine Online
                        </Button>
                    </Group>
                </Stack>
            </Card>

            {/* Mobile sticky save bar for financial settings */}
            {isDirty && (
                <Box className="form-sticky-bar" hiddenFrom="md">
                    <Button
                        fullWidth
                        leftSection={<Save size={16} />}
                        onClick={handleSave}
                        loading={saving}
                        disabled={!isSplitValid || !areFeesValid}
                    >
                        Salvar Configurações Financeiras
                    </Button>
                </Box>
            )}
        </Stack>
    );
}

export default Settings;
