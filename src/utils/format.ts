const brlFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
});

export function formatCurrency(value: number | undefined | null): string {
    const safeValue = typeof value === 'number' && Number.isFinite(value) ? value : 0;
    return brlFormatter.format(safeValue);
}
