import { jsPDF } from 'jspdf';
import type { Order } from '../services/api';
import { formatCurrency } from './format';
import { getOrderStatusMeta } from './orderStatus';

export async function exportOrdersPdfA4(orders: Order[]): Promise<'shared' | 'downloaded'> {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 10;
    const colGap = 8;
    const rowGap = 7;
    const colWidth = (pageWidth - margin * 2 - colGap) / 2; // 91mm
    const cardPadding = 4.5;
    const innerWidth = colWidth - cardPadding * 2;

    const generatedAt = new Date().toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    const drawPageHeader = () => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(5, 150, 105);
        doc.text(`Preciffica — Pedidos (${orders.length})`, margin, margin + 4);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(
            `Gerado em ${generatedAt} • Recorte nas linhas tracejadas`,
            pageWidth - margin,
            margin + 4,
            { align: 'right' }
        );

        doc.setDrawColor(203, 213, 225);
        doc.setLineDashPattern([], 0);
        doc.setLineWidth(0.3);
        doc.line(margin, margin + 6.5, pageWidth - margin, margin + 6.5);
    };

    const prepareCard = (order: Order) => {
        const statusLabel = getOrderStatusMeta(order.status).label;
        const dateLabel = new Date(order.date).toLocaleDateString('pt-BR');
        const channelLabel =
            order.saleType?.toLowerCase() === 'platform' ? 'Plataforma / iFood' : 'Venda Direta';

        const clientName = order.clientName || `Cliente #${order.clientId}`;
        const clientLines: string[] = [];
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        if (order.clientPhone) {
            clientLines.push(...doc.splitTextToSize(`Tel: ${order.clientPhone}`, innerWidth - 4));
        }
        if (order.clientLocation) {
            clientLines.push(...doc.splitTextToSize(`End: ${order.clientLocation}`, innerWidth - 4));
        }

        const itemEntries =
            order.items && order.items.length > 0
                ? order.items.map((item) => {
                      const label = `${item.quantity}x ${item.recipeName || `Receita #${item.recipeId}`}`;
                      const price = formatCurrency(item.subtotal ?? (item.unitPrice || 0) * item.quantity);
                      const wrapped = doc.splitTextToSize(label, innerWidth - 22) as string[];
                      return { wrapped, price };
                  })
                : [
                      {
                          wrapped: doc.splitTextToSize(order.itemsSummary || '1 item', innerWidth) as string[],
                          price: '',
                      },
                  ];

        const headerHeight = 11;
        const clientBoxHeight = 6 + clientLines.length * 4 + 2;
        const itemsHeaderHeight = 5;
        const itemsHeight = itemEntries.reduce((acc, e) => acc + e.wrapped.length * 4.2 + 1, 0);
        const footerHeight = (order.deliveryFee && order.deliveryFee > 0 ? 5 : 0) + 8;
        const totalHeight =
            cardPadding * 2 + headerHeight + clientBoxHeight + itemsHeaderHeight + itemsHeight + footerHeight + 5;

        return {
            order,
            statusLabel,
            dateLabel,
            channelLabel,
            clientName,
            clientLines,
            itemEntries,
            clientBoxHeight,
            totalHeight,
        };
    };

    const prepared = orders.map(prepareCard);

    drawPageHeader();
    let cursorY = margin + 10;

    for (let i = 0; i < prepared.length; i += 2) {
        const left = prepared[i];
        const right = prepared[i + 1];
        const rowHeight = Math.max(left.totalHeight, right ? right.totalHeight : 0);

        if (cursorY + rowHeight > pageHeight - margin) {
            doc.addPage();
            drawPageHeader();
            cursorY = margin + 10;
        }

        const pair = right ? [left, right] : [left];
        pair.forEach((card, colIdx) => {
            const x = margin + colIdx * (colWidth + colGap);
            const y = cursorY;

            // Dashed cut border
            doc.setDrawColor(100, 116, 139);
            doc.setLineWidth(0.4);
            doc.setLineDashPattern([2, 1.5], 0);
            doc.roundedRect(x, y, colWidth, rowHeight, 2, 2);
            doc.setLineDashPattern([], 0);

            let innerY = y + cardPadding + 3.5;

            // Header: Pedido #ID + Date/Channel + Status
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(15, 23, 42);
            doc.text(`Pedido #${card.order.id}`, x + cardPadding, innerY);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            doc.setTextColor(51, 65, 85);
            doc.text(card.statusLabel.toUpperCase(), x + colWidth - cardPadding, innerY, { align: 'right' });

            innerY += 4;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(100, 116, 139);
            doc.text(`${card.dateLabel} • ${card.channelLabel}`, x + cardPadding, innerY);

            innerY += 2.5;
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.25);
            doc.line(x + cardPadding, innerY, x + colWidth - cardPadding, innerY);
            innerY += 3;

            // Client box
            doc.setFillColor(248, 250, 252);
            doc.roundedRect(x + cardPadding, innerY - 1, innerWidth, card.clientBoxHeight, 1.5, 1.5, 'F');
            innerY += 3.5;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.setTextColor(15, 23, 42);
            doc.text(card.clientName, x + cardPadding + 2, innerY, { maxWidth: innerWidth - 4 });

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.2);
            doc.setTextColor(71, 85, 105);
            for (const line of card.clientLines) {
                innerY += 4;
                doc.text(line, x + cardPadding + 2, innerY);
            }

            innerY += 5.5;

            // Items
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(100, 116, 139);
            doc.text('ITENS', x + cardPadding, innerY);
            innerY += 4;

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(30, 41, 59);
            for (const item of card.itemEntries) {
                item.wrapped.forEach((line, idx) => {
                    doc.text(line, x + cardPadding, innerY);
                    if (idx === 0 && item.price) {
                        doc.setFont('helvetica', 'bold');
                        doc.setTextColor(71, 85, 105);
                        doc.text(item.price, x + colWidth - cardPadding, innerY, { align: 'right' });
                        doc.setFont('helvetica', 'normal');
                        doc.setTextColor(30, 41, 59);
                    }
                    innerY += 4.2;
                });
                innerY += 0.8;
            }

            // Footer pinned to bottom of card
            const footerBottom = y + rowHeight - cardPadding;
            const totalLineY = footerBottom - 1;
            const dividerY =
                card.order.deliveryFee && card.order.deliveryFee > 0 ? totalLineY - 9 : totalLineY - 4.5;

            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.25);
            doc.line(x + cardPadding, dividerY, x + colWidth - cardPadding, dividerY);

            if (card.order.deliveryFee && card.order.deliveryFee > 0) {
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(8.5);
                doc.setTextColor(71, 85, 105);
                doc.text('Taxa de Entrega', x + cardPadding, totalLineY - 4.8);
                doc.text(formatCurrency(card.order.deliveryFee), x + colWidth - cardPadding, totalLineY - 4.8, {
                    align: 'right',
                });
            }

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.setTextColor(15, 23, 42);
            doc.text('TOTAL A COBRAR', x + cardPadding, totalLineY);

            doc.setFontSize(11);
            doc.setTextColor(4, 120, 87);
            doc.text(formatCurrency(card.order.totalValue), x + colWidth - cardPadding, totalLineY, {
                align: 'right',
            });
        });

        cursorY += rowHeight + rowGap;
    }

    const fileName =
        orders.length === 1
            ? `pedido-${orders[0].id}-preciffica.pdf`
            : `pedidos-preciffica-${new Date().toISOString().split('T')[0]}.pdf`;

    const pdfBlob = doc.output('blob');
    const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

    if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [pdfFile] })
    ) {
        try {
            await navigator.share({
                files: [pdfFile],
                title: 'Pedidos Preciffica (A4)',
            });
            return 'shared';
        } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') {
                return 'shared';
            }
        }
    }

    doc.save(fileName);
    return 'downloaded';
}
