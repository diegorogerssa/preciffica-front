import { useState, useEffect } from 'react';
import { api, type Product } from '../services/api';

function Products() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        packageQuantity: 0,
        price: 0,
        supplier: '',
        unit: 'g'
    });

    useEffect(() => {
        loadProducts();
    }, []);

    const loadProducts = async () => {
        try {
            const response = await api.getProducts();
            if (response.isSuccess) {
                setProducts(response.data);
            }
        } catch (error) {
            console.error('Error loading products:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingProduct) {
                await api.updateProduct(editingProduct.id, formData);
            } else {
                await api.createProduct(formData);
            }
            setShowForm(false);
            setEditingProduct(null);
            setFormData({ name: '', packageQuantity: 0, price: 0, supplier: '', unit: 'g' });
            loadProducts();
        } catch (error) {
            console.error('Error saving product:', error);
        }
    };

    const handleEdit = (product: Product) => {
        setEditingProduct(product);
        setFormData({
            name: product.name,
            packageQuantity: product.packageQuantity,
            price: product.price,
            supplier: product.supplier || '',
            unit: product.unit || 'g'
        });
        setShowForm(true);
    };

    const handleDelete = async (id: number) => {
        if (confirm('Tem certeza que deseja deletar este ingrediente?')) {
            try {
                await api.deleteProduct(id);
                loadProducts();
            } catch (error) {
                console.error('Error deleting product:', error);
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
                            Ingredientes & Estoque
                        </h1>
                        <p style={{ color: '#6b7280', marginTop: '4px' }}>
                            Gerencie compras, fornecedores e histórico de preços.
                        </p>
                    </div>
                    <button
                        onClick={() => {
                            setShowForm(!showForm);
                            if (showForm) {
                                setEditingProduct(null);
                                setFormData({ name: '', packageQuantity: 0, price: 0, supplier: '', unit: 'g' });
                            }
                        }}
                        className="btn-primary"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <span style={{ fontSize: '18px' }}>+</span>
                        <span>{showForm ? 'Cancelar' : 'Novo Produto'}</span>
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
                        {editingProduct ? 'Editar Ingrediente' : 'Adicionar Ingrediente'}
                    </h3>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Nome
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    required
                                    style={{ width: '100%' }}
                                    placeholder="Ex: Farinha de Trigo"
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Fornecedor
                                </label>
                                <input
                                    type="text"
                                    value={formData.supplier}
                                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                                    style={{ width: '100%' }}
                                    placeholder="Nome do fornecedor"
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Quantidade (Embalagem)
                                </label>
                                <input
                                    type="number"
                                    value={formData.packageQuantity}
                                    onChange={(e) => setFormData({ ...formData, packageQuantity: parseInt(e.target.value) })}
                                    required
                                    style={{ width: '100%' }}
                                    placeholder="1000"
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Unidade
                                </label>
                                <select
                                    value={formData.unit}
                                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                    required
                                    style={{ width: '100%', padding: '10px 12px' }}
                                >
                                    <option value="g">Gramas (g)</option>
                                    <option value="kg">Quilogramas (kg)</option>
                                    <option value="ml">Mililitros (ml)</option>
                                    <option value="l">Litros (l)</option>
                                    <option value="un">Unidades (un)</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Preço (R$)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={formData.price}
                                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                                    required
                                    style={{ width: '100%' }}
                                    placeholder="0.00"
                                />
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button type="submit" className="btn-primary">
                                {editingProduct ? 'Atualizar' : 'Salvar'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(false);
                                    setEditingProduct(null);
                                    setFormData({ name: '', packageQuantity: 0, price: 0, supplier: '', unit: 'g' });
                                }}
                                className="btn-secondary"
                            >
                                Cancelar
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Products Table */}
            <div style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                overflow: 'hidden',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
            }}>
                <table style={{ width: '100%' }}>
                    <thead style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                        <tr>
                            <th style={{ padding: '16px', textAlign: 'left' }}>PRODUTO</th>
                            <th style={{ padding: '16px', textAlign: 'left' }}>FORNECEDOR</th>
                            <th style={{ padding: '16px', textAlign: 'left' }}>EMBALAGEM</th>
                            <th style={{ padding: '16px', textAlign: 'left' }}>PREÇO ATUAL</th>
                            <th style={{ padding: '16px', textAlign: 'right' }}>AÇÕES</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.length === 0 ? (
                            <tr>
                                <td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#9ca3af' }}>
                                    Nenhum produto cadastrado
                                </td>
                            </tr>
                        ) : (
                            products.map((product) => (
                                <tr key={product.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                                    <td style={{ padding: '16px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{
                                                width: '40px',
                                                height: '40px',
                                                borderRadius: '8px',
                                                backgroundColor: '#f0fdf4',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '20px'
                                            }}>
                                                📦
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: '500', color: '#111827' }}>{product.name}</div>
                                                <div style={{ fontSize: '13px', color: '#6b7280' }}>Ref: {product.id}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '16px', color: '#6b7280' }}>
                                        {product.supplier || '-'}
                                    </td>
                                    <td style={{ padding: '16px' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            <span style={{
                                                padding: '4px 12px',
                                                backgroundColor: '#eff6ff',
                                                color: '#1e40af',
                                                borderRadius: '12px',
                                                fontSize: '13px',
                                                fontWeight: '500',
                                                display: 'inline-block',
                                                width: 'fit-content'
                                            }}>
                                                {product.packageQuantity}{product.unit || 'g'}
                                            </span>
                                        </div>
                                    </td>
                                    <td style={{ padding: '16px' }}>
                                        <div style={{ fontWeight: '600', color: '#059669', fontSize: '15px' }}>
                                            R$ {product.price.toFixed(2)}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                                            R$ {(product.price / product.packageQuantity * 1000).toFixed(2)}/kg
                                        </div>
                                    </td>
                                    <td style={{ padding: '16px', textAlign: 'right' }}>
                                        <button
                                            onClick={() => handleEdit(product)}
                                            className="btn-warning"
                                            style={{ marginRight: '8px' }}
                                        >
                                            Ver Detalhes →
                                        </button>
                                        <button
                                            onClick={() => handleDelete(product.id)}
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

export default Products;
