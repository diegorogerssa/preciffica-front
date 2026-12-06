import { useMemo, useState } from 'react';
import { Badge, Box, Button, Group, Text, UnstyledButton } from '@mantine/core';
import type { SpreadsheetCell, SpreadsheetSheet } from '../services/api';
import { columnNumberToLetter } from '../utils/spreadsheetExtractor';

export interface GridHighlightMeta {
    label: string;
    color: string;
}

interface SpreadsheetGridProps {
    sheet: SpreadsheetSheet;
    mode: 'column' | 'cell';
    mappedColumns?: Record<string, GridHighlightMeta>;
    mappedCells?: Record<string, GridHighlightMeta>;
    startRow?: number;
    endRow?: number | null;
    onSelectColumn?: (colLetter: string) => void;
    onSelectCell?: (address: string, cell?: SpreadsheetCell) => void;
}

export function SpreadsheetGrid({
    sheet,
    mode,
    mappedColumns = {},
    mappedCells = {},
    startRow,
    endRow,
    onSelectColumn,
    onSelectCell,
}: SpreadsheetGridProps) {
    const [visibleLimit, setVisibleLimit] = useState(40);

    const maxCols = Math.max(1, Math.min(sheet.columnCount || 8, 26));
    const maxRowNumber = useMemo(() => {
        const lastRow = sheet.rows.reduce((max, r) => Math.max(max, r.rowNumber), 0);
        return Math.max(lastRow, sheet.rowCount || 0, 1);
    }, [sheet]);

    const colLetters = useMemo(
        () => Array.from({ length: maxCols }, (_, i) => columnNumberToLetter(i + 1)),
        [maxCols]
    );

    const cellLookup = useMemo(() => {
        const map = new Map<string, SpreadsheetCell>();
        for (const row of sheet.rows) {
            for (const cell of row.cells) {
                map.set(cell.address.toUpperCase(), cell);
            }
        }
        return map;
    }, [sheet]);

    const visibleRows = Math.min(maxRowNumber, visibleLimit);

    return (
        <Box>
            <Box
                style={{
                    border: '1px solid #cbd5e1',
                    borderRadius: 10,
                    overflowX: 'auto',
                    overflowY: 'auto',
                    maxHeight: 460,
                    backgroundColor: '#ffffff',
                }}
            >
                <table
                    style={{
                        borderCollapse: 'collapse',
                        width: '100%',
                        minWidth: maxCols * 110 + 44,
                        fontSize: 12,
                    }}
                >
                    <thead>
                        <tr>
                            <th
                                style={{
                                    position: 'sticky',
                                    top: 0,
                                    left: 0,
                                    zIndex: 4,
                                    width: 44,
                                    minWidth: 44,
                                    backgroundColor: '#f1f5f9',
                                    borderBottom: '1px solid #cbd5e1',
                                    borderRight: '1px solid #cbd5e1',
                                    padding: '6px 4px',
                                    textAlign: 'center',
                                    color: '#64748b',
                                    fontWeight: 700,
                                }}
                            >
                                #
                            </th>
                            {colLetters.map((col) => {
                                const colMeta = mappedColumns[col];
                                const clickable = mode === 'column' && Boolean(onSelectColumn);
                                return (
                                    <th
                                        key={col}
                                        onClick={() => {
                                            if (clickable && onSelectColumn) onSelectColumn(col);
                                        }}
                                        style={{
                                            position: 'sticky',
                                            top: 0,
                                            zIndex: 3,
                                            minWidth: 112,
                                            maxWidth: 190,
                                            backgroundColor: colMeta ? `${colMeta.color}18` : '#f8fafc',
                                            borderBottom: colMeta
                                                ? `2px solid ${colMeta.color}`
                                                : '1px solid #cbd5e1',
                                            borderRight: '1px solid #e2e8f0',
                                            padding: '6px 8px',
                                            textAlign: 'left',
                                            cursor: clickable ? 'pointer' : 'default',
                                            userSelect: 'none',
                                        }}
                                    >
                                        <Group justify="space-between" gap={4} wrap="nowrap">
                                            <Text size="xs" fw={800} c={colMeta ? colMeta.color : '#334155'}>
                                                Col {col}
                                            </Text>
                                            {colMeta && (
                                                <Badge
                                                    size="xs"
                                                    radius="sm"
                                                    style={{
                                                        backgroundColor: colMeta.color,
                                                        color: '#ffffff',
                                                        textTransform: 'none',
                                                    }}
                                                >
                                                    {colMeta.label}
                                                </Badge>
                                            )}
                                        </Group>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {Array.from({ length: visibleRows }, (_, idx) => {
                            const rowNum = idx + 1;
                            const isBeforeStart = typeof startRow === 'number' && rowNum < startRow;
                            const isAfterEnd =
                                typeof endRow === 'number' && endRow > 0 && rowNum > endRow;
                            const dimmed = isBeforeStart || isAfterEnd;

                            return (
                                <tr
                                    key={rowNum}
                                    style={{
                                        backgroundColor: dimmed
                                            ? '#f8fafc'
                                            : rowNum === startRow
                                                ? '#ecfdf5'
                                                : '#ffffff',
                                        opacity: dimmed ? 0.55 : 1,
                                    }}
                                >
                                    <td
                                        style={{
                                            position: 'sticky',
                                            left: 0,
                                            zIndex: 2,
                                            backgroundColor: rowNum === startRow ? '#d1fae5' : '#f1f5f9',
                                            borderRight: '1px solid #cbd5e1',
                                            borderBottom: '1px solid #e2e8f0',
                                            padding: '4px 6px',
                                            textAlign: 'center',
                                            fontWeight: 700,
                                            fontSize: 11,
                                            color: rowNum === startRow ? '#065f46' : '#64748b',
                                        }}
                                    >
                                        {rowNum}
                                    </td>
                                    {colLetters.map((col) => {
                                        const address = `${col}${rowNum}`;
                                        const cell = cellLookup.get(address);
                                        const colMeta = mappedColumns[col];
                                        const cellMeta = mappedCells[address];
                                        const highlight = cellMeta || (!dimmed ? colMeta : undefined);

                                        return (
                                            <td
                                                key={address}
                                                style={{
                                                    borderRight: '1px solid #e2e8f0',
                                                    borderBottom: '1px solid #e2e8f0',
                                                    padding: 0,
                                                    backgroundColor: cellMeta
                                                        ? `${cellMeta.color}22`
                                                        : !dimmed && colMeta
                                                            ? `${colMeta.color}0e`
                                                            : undefined,
                                                    outline: cellMeta
                                                        ? `2px solid ${cellMeta.color}`
                                                        : undefined,
                                                    outlineOffset: -2,
                                                }}
                                            >
                                                <UnstyledButton
                                                    type="button"
                                                    onClick={() => {
                                                        if (mode === 'column' && onSelectColumn) {
                                                            onSelectColumn(col);
                                                        } else if (mode === 'cell' && onSelectCell) {
                                                            onSelectCell(address, cell);
                                                        }
                                                    }}
                                                    style={{
                                                        width: '100%',
                                                        minHeight: 28,
                                                        padding: '4px 8px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: 6,
                                                        cursor: 'pointer',
                                                    }}
                                                    title={`${address}: ${cell?.formattedValue || '(vazio)'}`}
                                                >
                                                    <Text
                                                        fz={11.5}
                                                        c={cell ? '#0f172a' : '#cbd5e1'}
                                                        fw={highlight ? 600 : 400}
                                                        truncate
                                                        style={{ maxWidth: 155 }}
                                                    >
                                                        {cell?.formattedValue || '·'}
                                                    </Text>
                                                    {cellMeta && (
                                                        <Badge
                                                            size="xs"
                                                            radius="sm"
                                                            style={{
                                                                backgroundColor: cellMeta.color,
                                                                color: '#ffffff',
                                                                flexShrink: 0,
                                                                fontSize: 9,
                                                            }}
                                                        >
                                                            {cellMeta.label}
                                                        </Badge>
                                                    )}
                                                </UnstyledButton>
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </Box>

            {maxRowNumber > visibleRows && (
                <Group justify="space-between" mt={6}>
                    <Text size="xs" c="dimmed">
                        Exibindo {visibleRows} de {maxRowNumber} linhas
                    </Text>
                    <Button
                        size="compact-xs"
                        variant="light"
                        color="gray"
                        onClick={() => setVisibleLimit((prev) => prev + 60)}
                    >
                        Mostrar mais linhas (+60)
                    </Button>
                </Group>
            )}
        </Box>
    );
}
