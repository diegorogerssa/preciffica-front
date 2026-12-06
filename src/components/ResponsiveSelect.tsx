import { useState, type CSSProperties } from 'react';
import { Box, Button, Modal, Select, Stack, Text, type StyleProp } from '@mantine/core';
import { Check, ChevronDown } from 'lucide-react';

export interface ResponsiveSelectOption {
    value: string;
    label: string;
}

interface ResponsiveSelectProps {
    label?: string;
    description?: string;
    placeholder?: string;
    required?: boolean;
    clearable?: boolean;
    error?: string | null;
    size?: 'xs' | 'sm' | 'md';
    w?: StyleProp<string | number>;
    style?: CSSProperties;
    value: string | null;
    data: (string | ResponsiveSelectOption)[];
    onChange: (value: string | null) => void;
    modalTitle?: string;
}

export function ResponsiveSelect({
    label,
    description,
    placeholder = 'Selecione...',
    required,
    clearable,
    error,
    size = 'sm',
    w,
    style,
    value,
    data,
    onChange,
    modalTitle,
}: ResponsiveSelectProps) {
    const [mobileModalOpen, setMobileModalOpen] = useState(false);

    const normalizedOptions: ResponsiveSelectOption[] = data.map((opt) =>
        typeof opt === 'string' ? { value: opt, label: opt } : opt
    );
    const currentLabel =
        normalizedOptions.find((o) => o.value === value)?.label || placeholder;

    return (
        <Box w={w} style={style}>
            <Box visibleFrom="sm">
                <Select
                    label={label}
                    description={description}
                    placeholder={placeholder}
                    required={required}
                    clearable={clearable}
                    error={error}
                    size={size}
                    data={normalizedOptions}
                    value={value}
                    onChange={onChange}
                />
            </Box>

            <Box hiddenFrom="sm">
                {label && (
                    <Text component="label" size={size === 'xs' ? 'xs' : 'sm'} fw={500} display="block" mb={3}>
                        {label}
                        {required && (
                            <Text span c="red" ml={3}>
                                *
                            </Text>
                        )}
                    </Text>
                )}
                {description && (
                    <Text size="xs" c="dimmed" mb={4}>
                        {description}
                    </Text>
                )}
                <Button
                    type="button"
                    variant="default"
                    fullWidth
                    size={size}
                    justify="space-between"
                    rightSection={<ChevronDown size={15} />}
                    onClick={() => setMobileModalOpen(true)}
                    styles={{
                        root: {
                            fontWeight: 400,
                            borderColor: error ? 'var(--mantine-color-red-6)' : undefined,
                            color: value ? undefined : 'var(--mantine-color-dimmed)',
                        },
                    }}
                >
                    {currentLabel}
                </Button>
                {error && (
                    <Text size="xs" c="red" mt={4}>
                        {error}
                    </Text>
                )}
            </Box>

            <Modal
                opened={mobileModalOpen}
                onClose={() => setMobileModalOpen(false)}
                title={modalTitle || label || 'Selecionar opção'}
                centered
                size="sm"
            >
                <Stack gap="xs">
                    {normalizedOptions.map((opt) => {
                        const isCurrent = value === opt.value;
                        return (
                            <Button
                                key={opt.value}
                                type="button"
                                variant={isCurrent ? 'filled' : 'light'}
                                color={isCurrent ? 'emerald' : 'gray'}
                                size="md"
                                fullWidth
                                justify="space-between"
                                rightSection={isCurrent ? <Check size={16} /> : <span />}
                                onClick={() => {
                                    onChange(opt.value);
                                    setMobileModalOpen(false);
                                }}
                            >
                                {opt.label}
                            </Button>
                        );
                    })}
                    {clearable && value && (
                        <Button
                            type="button"
                            variant="subtle"
                            color="red"
                            size="sm"
                            onClick={() => {
                                onChange(null);
                                setMobileModalOpen(false);
                            }}
                        >
                            Limpar seleção
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="default"
                        size="xs"
                        mt="xs"
                        onClick={() => setMobileModalOpen(false)}
                    >
                        Cancelar
                    </Button>
                </Stack>
            </Modal>
        </Box>
    );
}
