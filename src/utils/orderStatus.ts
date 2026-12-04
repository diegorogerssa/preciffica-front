export const ORDER_STATUS_OPTIONS = [
    { value: 'Pending', label: 'Pendente' },
    { value: 'Processing', label: 'Em Preparo' },
    { value: 'Completed', label: 'Concluído' },
    { value: 'Cancelled', label: 'Cancelado' },
];

export function getOrderStatusMeta(status?: string) {
    switch (status) {
        case 'Processing':
            return { label: 'Em Preparo', color: 'blue' };
        case 'Completed':
            return { label: 'Concluído', color: 'emerald' };
        case 'Cancelled':
            return { label: 'Cancelado', color: 'red' };
        case 'Pending':
        default:
            return { label: 'Pendente', color: 'yellow' };
    }
}
