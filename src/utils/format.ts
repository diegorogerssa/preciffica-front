const brlFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
});

export function formatCurrency(value: number | undefined | null): string {
    const safeValue = typeof value === 'number' && Number.isFinite(value) ? value : 0;
    return brlFormatter.format(safeValue);
}

export function toNumeric(value: number | string | undefined | null): number {
    if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return 0;
        const parsed = Number(trimmed.replace(',', '.'));
        return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
}

export const DECIMAL_SEPARATORS = [',', '.'];
