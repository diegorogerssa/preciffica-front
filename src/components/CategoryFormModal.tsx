import { useEffect, useMemo, useState } from 'react';
import {
    Box,
    Button,
    Center,
    FileInput,
    Group,
    Loader,
    Modal,
    SegmentedControl,
    Stack,
    Switch,
    Text,
    TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Upload, X } from 'lucide-react';
import { api, type StoreCategory } from '../services/api';
import { CategoryIconPicker } from './CategoryIconPicker';
import { ConfirmModal } from './ConfirmModal';
import { useRegisterUnsavedChanges } from '../contexts/unsavedChangesDef';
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
    const [imageUrl, setImageUrl] = useState('');
    const [imagePublicId, setImagePublicId] = useState('');
    const [removeWhiteBg, setRemoveWhiteBg] = useState(true);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [saving, setSaving] = useState(false);
    const [nameError, setNameError] = useState('');
    const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

    const isDirty = useMemo(() => {
        if (!opened) return false;
        const initName = editingCategory?.name || '';
        const initMode = editingCategory?.imageUrl ? 'image' : 'icon';
        const initIcon = editingCategory?.iconKey || 'tag';
        const initImg = editingCategory?.imageUrl || '';
        return (
            name !== initName ||
            visualMode !== initMode ||
            iconKey !== initIcon ||
            imageUrl !== initImg
        );
    }, [opened, editingCategory, name, visualMode, iconKey, imageUrl]);

    useRegisterUnsavedChanges('category-modal', isDirty);

    const handleRequestClose = () => {
        if (isDirty) {
            setConfirmDiscardOpen(true);
            return;
        }
        onClose();
    };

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
        setRemoveWhiteBg(true);
        setNameError('');
    }, [opened, editingCategory]);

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
            setNameError('Informe o nome da categoria.');
            notifications.show({
                title: 'Atenção',
                message: 'Informe o nome da categoria.',
                color: 'yellow',
            });
            return;
        }
        setNameError('');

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
        <>
        <Modal
            opened={opened}
            onClose={handleRequestClose}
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
                        error={nameError || undefined}
                        value={name}
                        onChange={(e) => {
                            setName(e.currentTarget.value);
                            if (nameError && e.currentTarget.value.trim()) setNameError('');
                        }}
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
                        <CategoryIconPicker value={iconKey} onChange={setIconKey} />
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
                        <Button variant="default" onClick={handleRequestClose} disabled={saving}>
                            Cancelar
                        </Button>
                        <Button type="submit" color="emerald" loading={saving} disabled={uploadingImage}>
                            Salvar Categoria
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Modal>
        <ConfirmModal
            opened={confirmDiscardOpen}
            onClose={() => setConfirmDiscardOpen(false)}
            onConfirm={() => {
                setConfirmDiscardOpen(false);
                onClose();
            }}
            title="Descartar alterações?"
            message="Você tem alterações não salvas nesta categoria. Se fechar agora, os dados preenchidos serão perdidos."
            confirmLabel="Descartar"
        />
        </>
    );
}
