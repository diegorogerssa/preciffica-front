import { Modal, Text, Group, Button } from '@mantine/core';

interface ConfirmModalProps {
    opened: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title?: string;
    message: string;
    confirmLabel?: string;
    loading?: boolean;
}

export function ConfirmModal({
    opened,
    onClose,
    onConfirm,
    title = 'Confirmar ação',
    message,
    confirmLabel = 'Excluir',
    loading = false,
}: ConfirmModalProps) {
    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={title}
            centered
            size="sm"
            closeOnClickOutside={false}
            closeOnEscape={false}
            withCloseButton={false}
        >
            <Text size="sm" c="dimmed" mb="lg">
                {message}
            </Text>
            <Group justify="flex-end">
                <Button variant="default" onClick={onClose} disabled={loading}>
                    Cancelar
                </Button>
                <Button color="red" onClick={onConfirm} loading={loading}>
                    {confirmLabel}
                </Button>
            </Group>
        </Modal>
    );
}
