import { useEffect, useState } from 'react';
import {
    Box,
    Button,
    Center,
    FileInput,
    Group,
    Loader,
    Modal,
    SegmentedControl,
    SimpleGrid,
    Stack,
    Switch,
    Text,
    TextInput,
    UnstyledButton,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Search, Upload, X } from 'lucide-react';
import { api, type StoreCategory } from '../services/api';
import { CATEGORY_ICONS } from '../constants/categoryIcons';
import { removeLightBackgroundFromPng } from '../utils/pngBackground';

interface CategoryFormModalProps {
    opened: boolean;
    onClose: () => void;
    editingCategory?: StoreCategory | null;
    nextSortOrder: number;
    onSaved: (saved: StoreCategory) => void;
}

export function CategoryFormModal({
    opened,
    onClose,
    editingCategory,
    nextSortOrder,
    onSaved,
}: CategoryFormModalProps) {
    const [name, setName] = useState('');
    const [visualMode, setVisualMode] = useState<'icon' | 'image'>('icon');
    const [iconKey, setIconKey] = useState<string>('tag');
    const [iconSearch, setIconSearch] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [imagePublicId, setImagePublicId] = useState('');
    const [removeWhiteBg, setRemoveWhiteBg] = useState(true);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!opened) return;
        if (editingCategory) {
            setName(editingCategory.name);
            setVisualMode(editingCategory.imageUrl ? 'image' : 'icon');
            setIconKey(editingCategory.iconKey || 'tag');
            setImageUrl(editingCategory.imageUrl || '');
            setImagePublicId(editingCategory.imagePublicId || '');
        } else {
            setName('');
            setVisualMode('icon');
            setIconKey('tag');
            setImageUrl('');
            setImagePublicId('');
        }
        setIconSearch('');
        setRemoveWhiteBg(true);
    }, [opened, editingCategory]);

    const filteredIcons = CATEGORY_ICONS.filter((opt) =>
        opt.label.toLowerCase().includes(iconSearch.trim().toLowerCase()) ||
        opt.key.toLowerCase().includes(iconSearch.trim().toLowerCase())
    );

    const handleImageUpload = async (file: File | null) => {
        if (!file) return;
        setUploadingImage(true);
        try {
            const processed =
                removeWhiteBg && (file.type === 'image/png' || file.name.toLowerCase().endsWith('.png'))
                    ? await removeLightBackgroundFromPng(file)
                    : file;

            const res = await api.uploadCategoryImage(processed);
            if (res.isSuccess && res.data) {
                setImageUrl(res.data.url);
                setImagePublicId(res.data.publicId || '');
                notifications.show({
                    title: 'Imagem carregada',
                    message: 'Confira a prévia sem fundo abaixo e clique em Salvar.',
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
            setUploadingImage(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            notifications.show({
                title: 'Atenção',
                message: 'Informe o nome da categoria.',
                color: 'yellow',
            });
            return;
        }

        setSaving(true);
        try {
            const useImage = visualMode === 'image' && Boolean(imageUrl.trim());
            const payload = {
                name: name.trim(),
                iconKey: useImage ? null : iconKey,
                imageUrl: useImage ? imageUrl.trim() : null,
                imagePublicId: useImage ? imagePublicId.trim() || null : null,
                sortOrder: editingCategory ? editingCategory.sortOrder : nextSortOrder,
            };

            const res = editingCategory
                ? await api.updateCategory(editingCategory.id, payload)
                : await api.createCategory(payload);

            if (res.isSuccess && res.data) {
                notifications.show({
                    title: 'Sucesso',
                    message: editingCategory ? 'Categoria atualizada!' : 'Categoria criada!',
                    color: 'emerald',
                });
                onSaved(res.data);
                onClose();
            } else {
                notifications.show({
                    title: 'Atenção',
                    message: res.message || 'Não foi possível salvar a categoria.',
                    color: 'red',
                });
            }
        } catch (err) {
            notifications.show({
                title: 'Erro',
                message: err instanceof Error ? err.message : 'Erro ao salvar categoria.',
                color: 'red',
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
            centered
            size="md"
        >
            <form onSubmit={handleSubmit}>
                <Stack gap="sm">
                    <TextInput
                        label="Nome da Categoria"
                        placeholder="Ex: Bolos Decorados, Docinhos, Kits..."
                        required
                        maxLength={60}
                        value={name}
                        onChange={(e) => setName(e.currentTarget.value)}
                    />

                    <Box>
                        <Text size="sm" fw={500} mb={6}>
                            Visual da categoria na Vitrine
                        </Text>
                        <SegmentedControl
                            fullWidth
                            value={visualMode}
                            onChange={(v) => setVisualMode((v as 'icon' | 'image') || 'icon')}
                            data={[
                                { value: 'icon', label: 'Escolher Ícone' },
                                { value: 'image', label: 'Enviar Imagem (PNG)' },
                            ]}
                        />
                    </Box>

                    {visualMode === 'icon' ? (
                        <Stack gap="xs">
                            <TextInput
                                size="xs"
                                placeholder="Buscar ícone (ex: bolo, doce, café, kit...)"
                                leftSection={<Search size={13} />}
                                value={iconSearch}
                                onChange={(e) => setIconSearch(e.currentTarget.value)}
                            />
                            <Box
                                p="xs"
                                style={{
                                    borderRadius: 10,
                                    border: '1px solid #e2e8f0',
                                    backgroundColor: '#f8fafc',
                                    maxHeight: 220,
                                    overflowY: 'auto',
                                }}
                            >
                                <SimpleGrid cols={{ base: 4, sm: 5 }} spacing={6}>
                                    {filteredIcons.map((opt) => {
                                        const IconComp = opt.icon;
                                        const selected = iconKey === opt.key;
                                        return (
                                            <UnstyledButton
                                                key={opt.key}
                                                type="button"
                                                onClick={() => setIconKey(opt.key)}
                                                style={{
                                                    padding: '8px 4px',
                                                    borderRadius: 10,
                                                    border: selected
                                                        ? '2px solid #059669'
                                                        : '1px solid transparent',
                                                    backgroundColor: selected ? '#ecfdf5' : '#ffffff',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    gap: 4,
                                                }}
                                            >
                                                <IconComp size={22} color={opt.color} strokeWidth={1.9} />
                                                <Text size="10px" fw={selected ? 700 : 500} ta="center" lineClamp={1}>
                                                    {opt.label}
                                                </Text>
                                            </UnstyledButton>
                                        );
                                    })}
                                </SimpleGrid>
                            </Box>
                        </Stack>
                    ) : (
                        <Stack gap="xs">
                            <Switch
                                size="xs"
                                color="emerald"
                                label="Remover fundo branco automaticamente em arquivos PNG"
                                description="Deixa a imagem solta sem caixa ao redor na vitrine."
                                checked={removeWhiteBg}
                                onChange={(e) => setRemoveWhiteBg(e.currentTarget.checked)}
                            />
                            <FileInput
                                label="Arquivo de Imagem"
                                description="Recomendado: PNG com fundo transparente (ou branco para remoção automática)."
                                placeholder={imageUrl ? 'Trocar imagem...' : 'Selecionar PNG, JPG ou WEBP'}
                                accept="image/png,image/jpeg,image/webp"
                                leftSection={<Upload size={14} />}
                                disabled={uploadingImage}
                                value={null}
                                onChange={handleImageUpload}
                            />
                            {uploadingImage && (
                                <Group gap="xs">
                                    <Loader size="xs" />
                                    <Text size="xs" c="dimmed">Processando e enviando imagem...</Text>
                                </Group>
                            )}
                            {imageUrl && !uploadingImage && (
                                <Group gap="sm" align="center">
                                    <Center
                                        style={{
                                            width: 68,
                                            height: 68,
                                            borderRadius: 10,
                                            backgroundImage:
                                                'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                                            backgroundSize: '12px 12px',
                                            backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
                                            border: '1px solid #cbd5e1',
                                        }}
                                    >
                                        <img
                                            src={imageUrl}
                                            alt="Prévia da categoria"
                                            style={{ width: 54, height: 54, objectFit: 'contain' }}
                                        />
                                    </Center>
                                    <Button
                                        size="compact-xs"
                                        color="red"
                                        variant="subtle"
                                        leftSection={<X size={12} />}
                                        onClick={() => {
                                            setImageUrl('');
                                            setImagePublicId('');
                                        }}
                                    >
                                        Remover imagem
                                    </Button>
                                </Group>
                            )}
                        </Stack>
                    )}

                    <Group justify="flex-end" mt="sm">
                        <Button variant="default" onClick={onClose} disabled={saving}>
                            Cancelar
                        </Button>
                        <Button type="submit" color="emerald" loading={saving} disabled={uploadingImage}>
                            Salvar Categoria
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Modal>
    );
}
