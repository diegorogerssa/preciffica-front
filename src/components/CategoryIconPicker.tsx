import { useMemo, useState } from 'react';
import {
    Box,
    Button,
    Group,
    SimpleGrid,
    Stack,
    Text,
    TextInput,
    UnstyledButton,
} from '@mantine/core';
import { Search, X } from 'lucide-react';
import {
    CATEGORY_ICON_GROUPS,
    filterCategoryIcons,
    type CategoryIconGroup,
} from '../constants/categoryIcons';

interface CategoryIconPickerProps {
    value: string;
    onChange: (key: string) => void;
    compact?: boolean;
}

export function CategoryIconPicker({
    value,
    onChange,
    compact = false,
}: CategoryIconPickerProps) {
    const [search, setSearch] = useState('');
    const [activeGroup, setActiveGroup] = useState<CategoryIconGroup>('all');

    const filteredIcons = useMemo(
        () => filterCategoryIcons(search, activeGroup),
        [search, activeGroup]
    );

    return (
        <Stack gap={6}>
            <Group gap={6} wrap="nowrap">
                <TextInput
                    size="xs"
                    style={{ flex: 1 }}
                    placeholder="Buscar ícone (ex: bolo, brigadeiro, pizza, café, pet...)"
                    leftSection={<Search size={13} />}
                    rightSection={
                        search ? (
                            <UnstyledButton
                                type="button"
                                aria-label="Limpar busca de ícone"
                                onClick={() => setSearch('')}
                                style={{ display: 'flex', alignItems: 'center', color: '#64748b' }}
                            >
                                <X size={13} />
                            </UnstyledButton>
                        ) : null
                    }
                    value={search}
                    onChange={(e) => setSearch(e.currentTarget.value)}
                />
                <Text fz={11} c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                    {filteredIcons.length} {filteredIcons.length === 1 ? 'ícone' : 'ícones'}
                </Text>
            </Group>

            <Box
                style={{
                    display: 'flex',
                    gap: 6,
                    overflowX: 'auto',
                    paddingBottom: 4,
                    scrollbarWidth: 'thin',
                }}
            >
                {CATEGORY_ICON_GROUPS.map((grp) => {
                    const active = activeGroup === grp.key;
                    return (
                        <Button
                            key={grp.key}
                            type="button"
                            size="compact-xs"
                            radius="xl"
                            variant={active ? 'filled' : 'light'}
                            color={active ? 'emerald' : 'gray'}
                            style={{ flexShrink: 0 }}
                            onClick={() => setActiveGroup(grp.key)}
                        >
                            {grp.label}
                        </Button>
                    );
                })}
            </Box>

            <Box
                p={compact ? 6 : 'xs'}
                style={{
                    borderRadius: 10,
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#f8fafc',
                    maxHeight: compact ? 185 : 240,
                    overflowY: 'auto',
                }}
            >
                {filteredIcons.length === 0 ? (
                    <Stack align="center" gap={6} py="md">
                        <Text size="xs" c="dimmed" ta="center">
                            Nenhum ícone encontrado para "{search}".
                        </Text>
                        {activeGroup !== 'all' && (
                            <Button
                                type="button"
                                size="compact-xs"
                                variant="subtle"
                                color="emerald"
                                onClick={() => setActiveGroup('all')}
                            >
                                Buscar em todas as categorias
                            </Button>
                        )}
                    </Stack>
                ) : compact ? (
                    <SimpleGrid cols={{ base: 6, sm: 9 }} spacing={4}>
                        {filteredIcons.map((opt) => {
                            const IconComp = opt.icon;
                            const selected = value === opt.key;
                            return (
                                <UnstyledButton
                                    key={opt.key}
                                    type="button"
                                    title={opt.label}
                                    onClick={() => onChange(opt.key)}
                                    style={{
                                        padding: 6,
                                        borderRadius: 8,
                                        border: selected
                                            ? '2px solid #059669'
                                            : '1px solid transparent',
                                        backgroundColor: selected ? '#ecfdf5' : '#ffffff',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <IconComp size={18} color={opt.color} strokeWidth={1.9} />
                                </UnstyledButton>
                            );
                        })}
                    </SimpleGrid>
                ) : (
                    <SimpleGrid cols={{ base: 4, sm: 5 }} spacing={6}>
                        {filteredIcons.map((opt) => {
                            const IconComp = opt.icon;
                            const selected = value === opt.key;
                            return (
                                <UnstyledButton
                                    key={opt.key}
                                    type="button"
                                    title={opt.label}
                                    onClick={() => onChange(opt.key)}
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
                )}
            </Box>
        </Stack>
    );
}
