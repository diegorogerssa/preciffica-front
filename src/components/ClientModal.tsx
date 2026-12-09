import { useState, useEffect, useMemo } from 'react';
import { Modal, TextInput, Button, Group, Stack } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { api, type Client } from '../services/api';
import { ConfirmModal } from './ConfirmModal';
import { useRegisterUnsavedChanges } from '../contexts/unsavedChangesDef';

interface ClientModalProps {
    opened: boolean;
    onClose: () => void;
    client?: Client | null;
    onSaved: (createdClient?: Client) => void;
}

function formatPhoneBR(raw: string): string {
    const digits = raw.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 2) return digits.length ? `(${digits}` : '';
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function ClientModal({ opened, onClose, client, onSaved }: ClientModalProps) {
    const [saving, setSaving] = useState(false);
    const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
    const [form, setForm] = useState({
        name: '',
        email: '',
        phone: '',
        location: '',
    });

    const isDirty = useMemo(() => {
        if (!opened) return false;
        const init = {
            name: client?.name || '',
            email: client?.email || '',
            phone: client?.phone || '',
            location: client?.location || '',
        };
        return (
            form.name !== init.name ||
            form.email !== init.email ||
            form.phone !== init.phone ||
            form.location !== init.location
        );
    }, [opened, client, form]);

    useRegisterUnsavedChanges('client-modal', isDirty);

    const handleRequestClose = () => {
        if (isDirty) {
            setConfirmDiscardOpen(true);
            return;
        }
        onClose();
    };

    useEffect(() => {
        if (client) {
            setForm({
                name: client.name || '',
                email: client.email || '',
                phone: client.phone || '',
                location: client.location || '',
            });
        } else {
            setForm({ name: '', email: '', phone: '', location: '' });
        }
    }, [client, opened]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (client) {
                await api.updateClient(client.id, form);
                notifications.show({
                    title: 'Sucesso',
                    message: 'Cliente atualizado com sucesso!',
                    color: 'emerald',
                });
                onSaved();
            } else {
                const res = await api.createClient(form);
                notifications.show({
                    title: 'Sucesso',
                    message: 'Cliente cadastrado com sucesso!',
                    color: 'emerald',
                });
                onSaved({
                    id: res.data,
                    ...form,
                });
            }
            onClose();
        } catch (error) {
            console.error('Error saving client:', error);
            notifications.show({
                title: 'Erro',
                message: error instanceof Error ? error.message : 'Erro ao salvar cliente.',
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
            title={client ? 'Editar Cliente' : 'Novo Cliente'}
            centered
            closeOnClickOutside={false}
            closeOnEscape={false}
            withCloseButton={false}
        >
            <form onSubmit={handleSubmit}>
                <Stack gap="sm">
                    <TextInput
                        label="Nome"
                        placeholder="Ex: Maria Silva"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.currentTarget.value })}
                    />
                    <TextInput
                        label="Telefone / WhatsApp"
                        placeholder="(11) 99999-9999"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: formatPhoneBR(e.currentTarget.value) })}
                    />
                    <TextInput
                        label="E-mail (opcional)"
                        type="email"
                        placeholder="maria@email.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.currentTarget.value })}
                    />
                    <TextInput
                        label="Localização (opcional)"
                        placeholder="Centro, São Paulo"
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.currentTarget.value })}
                    />
                    <Group justify="flex-end" mt="md">
                        <Button variant="default" onClick={handleRequestClose} disabled={saving}>
                            Cancelar
                        </Button>
                        <Button type="submit" loading={saving}>
                            Salvar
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
            message="Você tem alterações não salvas neste cliente. Se fechar agora, os dados preenchidos serão perdidos."
            confirmLabel="Descartar"
        />
        </>
    );
}
