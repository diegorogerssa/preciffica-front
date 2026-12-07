import type { ClipboardEvent } from 'react';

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

/**
 * Normaliza textos colados com ponto decimal (ex.: "6.50" -> "6,50", "1,234.56" -> "1234,56")
 * para que o NumberInput com decimalSeparator="," não descarte o ponto decimal.
 */
export function normalizeDecimalText(raw: string): string {
    const trimmed = raw.trim().replace(/[^\d.,-]/g, '');
    if (!trimmed) return '';
    const hasDot = trimmed.includes('.');
    const hasComma = trimmed.includes(',');

    if (hasDot && hasComma) {
        const lastDot = trimmed.lastIndexOf('.');
        const lastComma = trimmed.lastIndexOf(',');
        if (lastDot > lastComma) {
            // Formato EN: "1,234.56" -> "1234,56"
            return trimmed.replace(/,/g, '').replace('.', ',');
        }
        // Formato PT-BR: "1.234,56" -> "1234,56"
        return trimmed.replace(/\./g, '');
    }

    if (hasDot) {
        const parts = trimmed.split('.');
        if (parts.length === 2) {
            return `${parts[0]},${parts[1]}`;
        }
        // Múltiplos pontos (ex.: "1.000.000") -> remove pontos de milhar
        return trimmed.replace(/\./g, '');
    }

    return trimmed;
}

/**
 * Handler reutilizável de onPaste para NumberInput com decimalSeparator=",".
 */
export function handleDecimalPaste(e: ClipboardEvent<HTMLInputElement>): void {
    const raw = e.clipboardData?.getData('text');
    if (!raw || !raw.includes('.')) return;

    const normalized = normalizeDecimalText(raw);
    if (!normalized) return;

    e.preventDefault();
    const input = e.currentTarget;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const nextValue = `${input.value.slice(0, start)}${normalized}${input.value.slice(end)}`;

    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (nativeSetter) {
        nativeSetter.call(input, nextValue);
    } else {
        input.value = nextValue;
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
}
