import type { StoreCheckoutField } from '../services/api';
import { formatCurrency } from './format';

export interface WhatsAppOrderItemLine {
    name: string;
    quantity: number;
    unitPrice: number;
}

export function buildSingleItemWhatsAppMessage(params: {
    storeName: string;
    greeting?: string | null;
    item: WhatsAppOrderItemLine;
}): string {
    const { storeName, greeting, item } = params;
    const subtotal = item.unitPrice * item.quantity;
    const openingLine = greeting?.trim() || `Olá, *${storeName}*! 🍰`;

    return [
        openingLine,
        'Vi o cardápio digital e gostaria de encomendar:',
        '',
        '📋 *ITEM SELECIONADO*',
        '────────────────────',
        `• *${item.quantity}x ${item.name}*`,
        `  ${formatCurrency(item.unitPrice)} un. → *${formatCurrency(subtotal)}*`,
        '────────────────────',
        '',
        'Poderia me confirmar a disponibilidade e prazo?',
    ].join('\n');
}

export function buildBagWhatsAppMessage(params: {
    storeName: string;
    greeting?: string | null;
    items: WhatsAppOrderItemLine[];
    fields: StoreCheckoutField[];
    values: Record<string, string | string[]>;
}): string {
    const { storeName, greeting, items, fields, values } = params;
    const total = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const openingLine = greeting?.trim() || `Olá, *${storeName}*! 🍰`;

    const itemLines = items.flatMap((i) => [
        `• *${i.quantity}x ${i.name}*`,
        `  ${formatCurrency(i.unitPrice)} un. → *${formatCurrency(i.unitPrice * i.quantity)}*`,
    ]);

    const detailLines: string[] = [];
    for (const field of fields) {
        const raw = values[field.id];
        const isEmpty = Array.isArray(raw) ? raw.length === 0 : !String(raw ?? '').trim();
        if (isEmpty) continue;

        const displayVal = Array.isArray(raw)
            ? raw.join(', ')
            : field.type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(String(raw))
                ? String(raw).split('-').reverse().join('/')
                : String(raw).trim();

        detailLines.push(`• *${field.label}:* ${displayVal}`);
    }

    const parts = [
        openingLine,
        'Gostaria de fazer um pedido pelo cardápio digital:',
        '',
        '📋 *RESUMO DO PEDIDO*',
        '────────────────────',
        ...itemLines,
        '────────────────────',
        `💰 *Total estimado: ${formatCurrency(total)}*`,
    ];

    if (detailLines.length > 0) {
        parts.push('', '📌 *INFORMAÇÕES DO PEDIDO*', ...detailLines);
    }

    parts.push('', 'Pode confirmar a disponibilidade? 😊');
    return parts.join('\n');
}

export function buildProductQuestionWhatsAppMessage(params: {
    storeName: string;
    greeting?: string | null;
    itemName: string;
}): string {
    const { storeName, greeting, itemName } = params;
    const openingLine = greeting?.trim() || `Olá, *${storeName}*! 😊`;

    return [
        openingLine,
        `Vi o item *${itemName}* no seu cardápio digital e gostaria de tirar uma dúvida sobre ele.`,
    ].join('\n');
}

export function buildSampleCheckoutValues(fields: StoreCheckoutField[]): Record<string, string | string[]> {
    const sample: Record<string, string | string[]> = {};
    for (const field of fields) {
        const lower = field.label.toLowerCase();
        if (field.type === 'checkbox') {
            sample[field.id] = field.options.slice(0, Math.min(2, field.options.length));
        } else if (field.type === 'radio' || field.type === 'select') {
            sample[field.id] = field.options[0] || '';
        } else if (field.type === 'date') {
            sample[field.id] = '2026-12-20';
        } else if (field.type === 'number') {
            sample[field.id] = '2';
        } else if (lower.includes('nome')) {
            sample[field.id] = 'Maria Silva';
        } else if (lower.includes('endere')) {
            sample[field.id] = 'Rua das Flores, 123';
        } else if (lower.includes('obs') || field.type === 'textarea') {
            sample[field.id] = field.placeholder?.replace(/^Ex:\s*/i, '') || 'Sem morango, entregar às 16h';
        } else {
            sample[field.id] = field.placeholder?.replace(/^Ex:\s*/i, '') || 'Informação exemplo';
        }
    }
    return sample;
}
