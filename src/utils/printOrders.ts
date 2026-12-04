import type { Order } from '../services/api';
import { formatCurrency } from './format';
import { getOrderStatusMeta } from './orderStatus';

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function printOrdersA4(orders: Order[]) {
    if (!orders || orders.length === 0) return;

    const generatedAt = new Date().toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    const cardsHtml = orders
        .map((order) => {
            const statusLabel = getOrderStatusMeta(order.status).label;
            const dateLabel = new Date(order.date).toLocaleDateString('pt-BR');
            const channelLabel =
                order.saleType?.toLowerCase() === 'platform' ? 'Plataforma / iFood' : 'Venda Direta';

            const itemsRows =
                order.items && order.items.length > 0
                    ? order.items
                          .map(
                              (item) => `
                            <div class="item-row">
                                <span class="item-name"><strong>${item.quantity}x</strong> ${escapeHtml(item.recipeName || `Receita #${item.recipeId}`)}</span>
                                <span class="item-price">${escapeHtml(formatCurrency(item.subtotal ?? (item.unitPrice || 0) * item.quantity))}</span>
                            </div>`
                          )
                          .join('')
                    : `<div class="item-row"><span class="item-name">${escapeHtml(order.itemsSummary || '1 item')}</span></div>`;

            const deliveryRow =
                order.deliveryFee && order.deliveryFee > 0
                    ? `<div class="total-sub"><span>Taxa de Entrega</span><span>${escapeHtml(formatCurrency(order.deliveryFee))}</span></div>`
                    : '';

            const phoneLine = order.clientPhone
                ? `<div class="client-meta">Tel: ${escapeHtml(order.clientPhone)}</div>`
                : '';

            const locationLine = order.clientLocation
                ? `<div class="client-meta">End: ${escapeHtml(order.clientLocation)}</div>`
                : '';

            return `
                <article class="order-card">
                    <span class="cut-mark" aria-hidden="true">✂</span>
                    <div class="card-header">
                        <div>
                            <div class="order-id">Pedido #${order.id}</div>
                            <div class="order-date">${escapeHtml(dateLabel)} • ${escapeHtml(channelLabel)}</div>
                        </div>
                        <span class="status-pill">${escapeHtml(statusLabel)}</span>
                    </div>

                    <div class="client-box">
                        <div class="client-name">${escapeHtml(order.clientName || `Cliente #${order.clientId}`)}</div>
                        ${phoneLine}
                        ${locationLine}
                    </div>

                    <div class="items-box">
                        <div class="section-label">ITENS</div>
                        ${itemsRows}
                    </div>

                    <div class="card-footer">
                        ${deliveryRow}
                        <div class="total-main">
                            <span>TOTAL A COBRAR</span>
                            <strong>${escapeHtml(formatCurrency(order.totalValue))}</strong>
                        </div>
                    </div>
                </article>
            `;
        })
        .join('');

    const html = `<!doctype html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8" />
    <title>Preciffica — Impressão de Pedidos</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 10mm;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
            color: #0f172a;
            background: #ffffff;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        .sheet-header {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            padding-bottom: 6px;
            margin-bottom: 10px;
            border-bottom: 1px solid #cbd5e1;
            font-size: 11px;
            color: #475569;
        }
        .sheet-header strong {
            font-size: 13px;
            color: #059669;
        }
        .cards-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 8mm;
        }
        .order-card {
            position: relative;
            border: 1.5px dashed #64748b;
            border-radius: 8px;
            padding: 12px 13px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            break-inside: avoid;
            page-break-inside: avoid;
            background: #ffffff;
        }
        .cut-mark {
            position: absolute;
            top: -9px;
            right: 10px;
            background: #ffffff;
            padding: 0 4px;
            font-size: 11px;
            color: #64748b;
        }
        .card-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 8px;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 6px;
        }
        .order-id {
            font-size: 14px;
            font-weight: 700;
            color: #0f172a;
        }
        .order-date {
            font-size: 10px;
            color: #64748b;
            margin-top: 1px;
        }
        .status-pill {
            font-size: 10px;
            font-weight: 700;
            padding: 2px 7px;
            border-radius: 999px;
            border: 1px solid #cbd5e1;
            background: #f8fafc;
            color: #334155;
            white-space: nowrap;
        }
        .client-box {
            background: #f8fafc;
            border-radius: 6px;
            padding: 6px 8px;
        }
        .client-name {
            font-size: 12px;
            font-weight: 700;
            color: #0f172a;
        }
        .client-meta {
            font-size: 10.5px;
            color: #475569;
            margin-top: 2px;
        }
        .section-label {
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.06em;
            color: #64748b;
            margin-bottom: 4px;
        }
        .items-box {
            display: flex;
            flex-direction: column;
            gap: 3px;
        }
        .item-row {
            display: flex;
            justify-content: space-between;
            gap: 8px;
            font-size: 11.5px;
            line-height: 1.35;
        }
        .item-name {
            color: #1e293b;
        }
        .item-price {
            color: #475569;
            white-space: nowrap;
            font-weight: 600;
        }
        .card-footer {
            margin-top: auto;
            border-top: 1px solid #e2e8f0;
            padding-top: 6px;
            display: flex;
            flex-direction: column;
            gap: 3px;
        }
        .total-sub {
            display: flex;
            justify-content: space-between;
            font-size: 10.5px;
            color: #475569;
        }
        .total-main {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            font-size: 12px;
            color: #0f172a;
        }
        .total-main strong {
            font-size: 14px;
            color: #047857;
        }
    </style>
</head>
<body>
    <header class="sheet-header">
        <strong>Preciffica — Pedidos (${orders.length})</strong>
        <span>Impresso em ${escapeHtml(generatedAt)} • Recorte nas linhas tracejadas</span>
    </header>
    <main class="cards-grid">
        ${cardsHtml}
    </main>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
        document.body.removeChild(iframe);
        return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const triggerPrint = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
            if (document.body.contains(iframe)) {
                document.body.removeChild(iframe);
            }
        }, 1500);
    };

    setTimeout(triggerPrint, 150);
}
