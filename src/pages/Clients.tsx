import { useState, useEffect } from 'react';
import { api, type Client } from '../services/api';

function Clients() {
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingClient, setEditingClient] = useState<Client | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        location: ''
    });

    useEffect(() => {
        loadClients();
    }, []);

    const loadClients = async () => {
        try {
            const response = await api.getClients();
            if (response.isSuccess) setClients(response.data);
        } catch (error) {
            console.error('Error loading clients:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingClient) {
                await api.updateClient(editingClient.id, formData);
            } else {
                await api.createClient(formData);
            }
            setShowForm(false);
            setEditingClient(null);
            setFormData({ name: '', email: '', phone: '', location: '' });
            loadClients();
        } catch (error) {
            console.error('Error saving client:', error);
        }
    };

    const handleEdit = (client: Client) => {
        setEditingClient(client);
        setFormData({
            name: client.name,
            email: client.email,
            phone: client.phone,
            location: client.location
        });
        setShowForm(true);
    };

    const handleDelete = async (id: number) => {
        if (confirm('Tem certeza que deseja deletar este cliente?')) {
            try {
                await api.deleteClient(id);
                loadClients();
            } catch (error) {
                console.error('Error deleting client:', error);
            }
        }
    };

    if (loading) return <div style={{ textAlign: 'center', padding: '40px' }}>Carregando...</div>;

    return (
        <div>
            {/* Header */}
            <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div>
                        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', margin: 0 }}>
                            Clientes
                        </h1>
                        <p style={{ color: '#6b7280', marginTop: '4px' }}>
                            Gerencie seus clientes e informações de contato.
                        </p>
                    </div>
                    <button
                        onClick={() => {
                            setShowForm(!showForm);
                            if (showForm) {
                                setEditingClient(null);
                                setFormData({ name: '', email: '', phone: '', location: '' });
                            }
                        }}
                        className="btn-primary"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <span style={{ fontSize: '18px' }}>+</span>
                        <span>{showForm ? 'Cancelar' : 'Novo Cliente'}</span>
                    </button>
                </div>
            </div>

            {/* Form Modal */}
            {showForm && (
                <div style={{
                    backgroundColor: 'white',
                    padding: '24px',
                    borderRadius: '12px',
                    marginBottom: '24px',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                    <h3 style={{ marginBottom: '20px', fontSize: '18px', fontWeight: '600' }}>
                        {editingClient ? 'Editar Cliente' : 'Adicionar Cliente'}
                    </h3>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Nome Completo
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    required
                                    style={{ width: '100%' }}
                                    placeholder="Ex: Maria Silva"
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    E-mail
                                </label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    required
                                    style={{ width: '100%' }}
                                    placeholder="maria@exemplo.com"
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Telefone
                                </label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    required
                                    style={{ width: '100%' }}
                                    placeholder="(11) 98765-4321"
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Localização
                                </label>
                                <input
                                    type="text"
                                    value={formData.location}
                                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                    style={{ width: '100%' }}
                                    placeholder="São Paulo, SP"
                                />
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button type="submit" className="btn-primary">
                                {editingClient ? 'Atualizar' : 'Salvar'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(false);
                                    setEditingClient(null);
                                    setFormData({ name: '', email: '', phone: '', location: '' });
                                }}
                                className="btn-secondary"
                            >
                                Cancelar
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Clients Table */}
            <div style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                overflow: 'hidden',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
            }}>
                <table style={{ width: '100%' }}>
                    <thead style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                        <tr>
                            <th style={{ padding: '16px', textAlign: 'left' }}>CLIENTE</th>
                            <th style={{ padding: '16px', textAlign: 'left' }}>E-MAIL</th>
                            <th style={{ padding: '16px', textAlign: 'left' }}>TELEFONE</th>
                            <th style={{ padding: '16px', textAlign: 'left' }}>LOCALIZAÇÃO</th>
                            <th style={{ padding: '16px', textAlign: 'left' }}>DESDE</th>
                            <th style={{ padding: '16px', textAlign: 'right' }}>AÇÕES</th>
                        </tr>
                    </thead>
                    <tbody>
                        {clients.length === 0 ? (
                            <tr>
                                <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#9ca3af' }}>
                                    Nenhum cliente cadastrado
                                </td>
                            </tr>
                        ) : (
                            clients.map((client) => (
                                <tr key={client.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                                    <td style={{ padding: '16px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{
                                                width: '40px',
                                                height: '40px',
                                                borderRadius: '50%',
                                                backgroundColor: '#dbeafe',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '18px',
                                                fontWeight: '600',
                                                color: '#1e40af'
                                            }}>
                                                {client.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: '500', color: '#111827' }}>{client.name}</div>
                                                <div style={{ fontSize: '13px', color: '#6b7280' }}>ID: {client.id}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '16px', color: '#6b7280' }}>
                                        {client.email}
                                    </td>
                                    <td style={{ padding: '16px', color: '#6b7280' }}>
                                        {client.phone || '-'}
                                    </td>
                                    <td style={{ padding: '16px' }}>
                                        <span style={{
                                            padding: '4px 12px',
                                            backgroundColor: '#f0fdf4',
                                            color: '#059669',
                                            borderRadius: '12px',
                                            fontSize: '13px',
                                            fontWeight: '500'
                                        }}>
                                            {client.location || 'Não informado'}
                                        </span>
                                    </td>
                                    <td style={{ padding: '16px', color: '#6b7280' }}>
                                        {client.registrationYear}
                                    </td>
                                    <td style={{ padding: '16px', textAlign: 'right' }}>
                                        <button
                                            onClick={() => handleEdit(client)}
                                            className="btn-warning"
                                            style={{ marginRight: '8px' }}
                                        >
                                            Editar
                                        </button>
                                        <button
                                            onClick={() => handleDelete(client.id)}
                                            className="btn-danger"
                                        >
                                            Deletar
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default Clients;
