import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Modal, Stack, Group, Button, Text, Box, Badge, Divider, SimpleGrid } from '@mantine/core';
import { Printer, FileDown, Scissors } from 'lucide-react';
import { notifications } from '@mantine/notifications';
import type { Order } from '../services/api';
import { formatCurrency } from '../utils/format';
import { getOrderStatusMeta } from '../utils/orderStatus';
import { exportOrdersPdfA4 } from '../utils/printOrders';

interface PrintOrdersModalProps {
    orders: Order[];
    opened: boolean;
    onClose: () => void;
}

function isIosStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    return isIos && isStandalone;
}

export function PrintOrdersModal({ orders, opened, onClose }: PrintOrdersModalProps) {
    const [exportingPdf, setExportingPdf] = useState(false);
    const iosStandalone = isIosStandalone();

    if (!opened || orders.length === 0) return null;

    const generatedAt = new Date().toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    const handleDirectPrint = () => {
        // Synchronous call inside user click gesture (prevents Safari auto-print block)
        window.print();
    };

    const handleExportPdf = async () => {
        setExportingPdf(true);
        try {
            const mode = await exportOrdersPdfA4(orders);
            if (mode === 'downloaded') {
                notifications.show({
                    title: 'PDF A4 gerado',
                    message: 'Arquivo salvo com sucesso! Abra para imprimir ou compartilhar.',
                    color: 'emerald',
                });
            }
        } catch (error) {
            console.error('Error generating A4 PDF:', error);
            notifications.show({
                title: 'Erro',
                message: 'Não foi possível gerar o PDF A4.',
                color: 'red',
            });
        } finally {
            setExportingPdf(false);
        }
    };

    const renderOrderCard = (order: Order, forPrint: boolean) => {
        const statusLabel = getOrderStatusMeta(order.status).label;
        const dateLabel = new Date(order.date).toLocaleDateString('pt-BR');
        const channelLabel =
            order.saleType?.toLowerCase() === 'platform' ? 'Plataforma / iFood' : 'Venda Direta';

        return (
            <div key={order.id} className={forPrint ? 'print-order-card' : 'preview-order-card'}>
                <span className="print-cut-mark" aria-hidden="true">✂</span>

                <div className="print-card-header">
                    <div>
                        <div className="print-order-id">Pedido #{order.id}</div>
                        <div className="print-order-date">
                            {dateLabel} • {channelLabel}
                        </div>
                    </div>
                    <span className="print-status-pill">{statusLabel}</span>
                </div>

                <div className="print-client-box">
                    <div className="print-client-name">
                        {order.clientName || `Cliente #${order.clientId}`}
                    </div>
                    {order.clientPhone && (
                        <div className="print-client-meta">Tel: {order.clientPhone}</div>
                    )}
                    {order.clientLocation && (
                        <div className="print-client-meta">End: {order.clientLocation}</div>
                    )}
                </div>

                <div className="print-items-box">
                    <div className="print-section-label">ITENS</div>
                    {order.items && order.items.length > 0 ? (
                        order.items.map((item, idx) => (
                            <div key={`${item.recipeId}-${idx}`} className="print-item-row">
                                <span className="print-item-name">
                                    <strong>{item.quantity}x</strong>{' '}
                                    {item.recipeName || `Receita #${item.recipeId}`}
                                </span>
                                <span className="print-item-price">
                                    {formatCurrency(item.subtotal ?? (item.unitPrice || 0) * item.quantity)}
                                </span>
                            </div>
                        ))
                    ) : (
                        <div className="print-item-row">
                            <span className="print-item-name">{order.itemsSummary || '1 item'}</span>
                        </div>
                    )}
                </div>

                <div className="print-card-footer">
                    {order.deliveryFee && order.deliveryFee > 0 ? (
                        <div className="print-total-sub">
                            <span>Taxa de Entrega</span>
                            <span>{formatCurrency(order.deliveryFee)}</span>
                        </div>
                    ) : null}
                    <div className="print-total-main">
                        <span>TOTAL A COBRAR</span>
                        <strong>{formatCurrency(order.totalValue)}</strong>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <>
            <Modal
                opened={opened}
                onClose={onClose}
                title={`Impressão A4 (${orders.length} ${orders.length === 1 ? 'pedido' : 'pedidos'})`}
                centered
                size="lg"
                lockScroll
            >
                <Stack gap="md">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                        <Group gap={6}>
                            <Scissors size={15} color="#64748b" />
                            <Text size="xs" c="dimmed">
                                Cards organizados em 2 colunas na folha A4 com guias tracejadas para recorte.
                            </Text>
                        </Group>
                        <Badge variant="light" color="emerald" size="xs">
                            Sem dados de lucro
                        </Badge>
                    </Group>

                    {iosStandalone ? (
                        <Stack gap="xs">
                            <Button
                                fullWidth
                                leftSection={<Printer size={16} />}
                                onClick={handleExportPdf}
                                loading={exportingPdf}
                                color="emerald"
                            >
                                Imprimir / Compartilhar PDF A4
                            </Button>
                            <Text size="xs" c="dimmed">
                                Na janela do iOS que abrir, toque em <strong>Imprimir</strong> (AirPrint) ou <strong>Salvar em Arquivos</strong>.
                            </Text>
                        </Stack>
                    ) : (
                        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                            <Button
                                leftSection={<FileDown size={16} />}
                                onClick={handleExportPdf}
                                loading={exportingPdf}
                                color="emerald"
                            >
                                Salvar / Compartilhar PDF A4
                            </Button>
                            <Button
                                variant="default"
                                leftSection={<Printer size={16} />}
                                onClick={handleDirectPrint}
                            >
                                Imprimir Direto
                            </Button>
                        </SimpleGrid>
                    )}

                    <Divider />

                    <Box className="modal-scroll-list" style={{ maxHeight: '48dvh', padding: 10 }}>
                        <div className="preview-cards-grid">
                            {orders.map((order) => renderOrderCard(order, false))}
                        </div>
                    </Box>

                    <Group justify="flex-end">
                        <Button variant="default" size="xs" onClick={onClose}>
                            Fechar
                        </Button>
                    </Group>
                </Stack>
            </Modal>

            {/* Portal dedicated to synchronous window.print() via @media print */}
            {createPortal(
                <div id="preciffica-print-root" aria-hidden="true">
                    <header className="print-sheet-header">
                        <strong>Preciffica — Pedidos ({orders.length})</strong>
                        <span>Impresso em {generatedAt} • Recorte nas linhas tracejadas</span>
                    </header>
                    <div className="print-cards-grid">
                        {orders.map((order) => renderOrderCard(order, true))}
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}
