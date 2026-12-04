import { useState, useEffect } from 'react';
import { Modal, TextInput, Button, Group, Stack } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { api, type Client } from '../services/api';

interface ClientModalProps {
    opened: boolean;
    onClose: () => void;
    client?: Client | null;
    onSaved: (createdClient?: Client) => void;
}

export function ClientModal({ opened, onClose, client, onSaved }: ClientModalProps) {
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        name: '',
        email: '',
        phone: '',
        location: '',
    });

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
                onSaved();
            } else {
                const res = await api.createClient(form);
                onSaved({
                    id: res.data,
                    ...form,
                });
            }
            onClose();
        } catch (error) {
            console.error('Error saving client:', error);
            notifications.show({ title: 'Erro', message: 'Erro ao salvar cliente.', color: 'red' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={client ? 'Editar Cliente' : 'Novo Cliente'}
            centered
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
                        label="E-mail"
                        type="email"
                        placeholder="maria@email.com"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.currentTarget.value })}
                    />
                    <TextInput
                        label="Telefone"
                        placeholder="(11) 99999-9999"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.currentTarget.value })}
                    />
                    <TextInput
                        label="Localização"
                        placeholder="Centro, São Paulo"
                        required
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.currentTarget.value })}
                    />
                    <Group justify="flex-end" mt="md">
                        <Button variant="default" onClick={onClose} disabled={saving}>
                            Cancelar
                        </Button>
                        <Button type="submit" loading={saving}>
                            Salvar
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Modal>
    );
}
