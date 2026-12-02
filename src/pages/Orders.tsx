import { useState, useEffect } from 'react';
import { api, type Order } from '../services/api';

function Orders() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadOrders();
    }, []);

    const loadOrders = async () => {
        try {
            const response = await api.getOrders();
            if (response.isSuccess) setOrders(response.data);
        } catch (error) {
            console.error('Error loading orders:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (confirm('Delete this order?')) {
            try {
                await api.deleteOrder(id);
                loadOrders();
            } catch (error) {
                console.error('Error deleting order:', error);
            }
        }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div>
            <h1>Orders</h1>
            <table style={{ width: '100%', backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', marginTop: '20px' }}>
                <thead style={{ backgroundColor: '#f8fafc' }}>
                    <tr>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Date</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Client</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Items</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Total</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Profit</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map((order) => (
                        <tr key={order.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                            <td style={{ padding: '12px' }}>{new Date(order.date).toLocaleDateString()}</td>
                            <td style={{ padding: '12px' }}>{order.clientName}</td>
                            <td style={{ padding: '12px' }}>{order.itemsSummary}</td>
                            <td style={{ padding: '12px' }}>R$ {order.totalValue.toFixed(2)}</td>
                            <td style={{ padding: '12px' }}>R$ {order.netProfit.toFixed(2)}</td>
                            <td style={{ padding: '12px' }}>{order.status}</td>
                            <td style={{ padding: '12px' }}>
                                <button onClick={() => handleDelete(order.id)} style={{
                                    padding: '5px 10px', backgroundColor: '#ef4444', color: 'white',
                                    border: 'none', borderRadius: '3px', cursor: 'pointer'
                                }}>Delete</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default Orders;
