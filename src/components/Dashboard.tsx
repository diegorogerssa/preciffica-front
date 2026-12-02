import { useEffect, useState } from 'react';
import { api, type DashboardMetrics } from '../services/api';

function Dashboard() {
    const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await api.getDashboardSummary();
                if (response.isSuccess) {
                    setMetrics(response.data);
                } else {
                    setError(response.message);
                }
            } catch (err) {
                setError('Failed to fetch dashboard data');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) return <div>Loading...</div>;
    if (error) return <div>Error: {error}</div>;
    if (!metrics) return null;

    return (
        <div style={{ padding: '20px' }}>
            <h1>Dashboard</h1>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
                <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
                    <h3>Total Revenue</h3>
                    <p style={{ fontSize: '24px', fontWeight: 'bold' }}>
                        R$ {metrics.totalRevenue.toFixed(2)}
                    </p>
                </div>
                <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
                    <h3>Net Profit</h3>
                    <p style={{ fontSize: '24px', fontWeight: 'bold' }}>
                        R$ {metrics.netProfit.toFixed(2)}
                    </p>
                </div>
                <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
                    <h3>Orders Count</h3>
                    <p style={{ fontSize: '24px', fontWeight: 'bold' }}>
                        {metrics.ordersCount}
                    </p>
                </div>
                <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
                    <h3>Stock Alerts</h3>
                    <p style={{ fontSize: '24px', fontWeight: 'bold' }}>
                        {metrics.stockAlertsCount}
                    </p>
                </div>
            </div>
            <div style={{ marginTop: '20px', padding: '20px', border: '1px solid #ccc', borderRadius: '8px' }}>
                <h3>Margin Percentage</h3>
                <p style={{ fontSize: '24px', fontWeight: 'bold' }}>
                    {metrics.marginPercentage.toFixed(2)}%
                </p>
            </div>
        </div>
    );
}

export default Dashboard;
