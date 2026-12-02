import { useState, useEffect } from 'react';
import { api, type Product, type Recipe, type RecipePricingResult } from '../services/api';

function Recipes() {
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showProductModal, setShowProductModal] = useState(false);
    const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
    const [formData, setFormData] = useState({ name: '', cost: 0 });
    const [selectedIngredients, setSelectedIngredients] = useState<{ productId: number; quantity: number }[]>([]);
    const [pricing, setPricing] = useState<RecipePricingResult | null>(null);

    // New product form
    const [newProductData, setNewProductData] = useState({
        name: '',
        packageQuantity: 0,
        price: 0,
        supplier: '',
        unit: 'g'
    });

    useEffect(() => {
        loadRecipes();
        loadProducts();
    }, []);

    const loadRecipes = async () => {
        try {
            const response = await api.getRecipes();
            if (response.isSuccess) setRecipes(response.data);
        } catch (error) {
            console.error('Error loading recipes:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadProducts = async () => {
        try {
            const response = await api.getProducts();
            if (response.isSuccess) setProducts(response.data);
        } catch (error) {
            console.error('Error loading products:', error);
        }
    };

    const calculateTotalCost = () => {
        return selectedIngredients.reduce((total, ing) => {
            const product = products.find(p => p.id === ing.productId);
            if (product) {
                const costPerGram = product.price / product.packageQuantity;
                return total + (costPerGram * ing.quantity);
            }
            return total;
        }, 0);
    };

    const calculatePricing = async (cost: number) => {
        try {
            const response = await api.calculatePricing(cost, 30);
            if (response.isSuccess) setPricing(response.data);
        } catch (error) {
            console.error('Error calculating pricing:', error);
        }
    };

    const handleAddIngredient = (productId: number) => {
        if (!selectedIngredients.find(i => i.productId === productId)) {
            setSelectedIngredients([...selectedIngredients, { productId, quantity: 100 }]);
        }
    };

    const handleRemoveIngredient = (productId: number) => {
        setSelectedIngredients(selectedIngredients.filter(i => i.productId !== productId));
    };

    const handleQuantityChange = (productId: number, quantity: number) => {
        setSelectedIngredients(selectedIngredients.map(i =>
            i.productId === productId ? { ...i, quantity } : i
        ));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const totalCost = calculateTotalCost();
        try {
            if (editingRecipe) {
                await api.updateRecipe(editingRecipe.id, { ...formData, cost: totalCost });
            } else {
                await api.createRecipe({ ...formData, cost: totalCost });
            }
            setShowForm(false);
            setEditingRecipe(null);
            setFormData({ name: '', cost: 0 });
            setSelectedIngredients([]);
            setPricing(null);
            loadRecipes();
        } catch (error) {
            console.error('Error saving recipe:', error);
        }
    };

    const handleCreateProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.createProduct(newProductData);
            setShowProductModal(false);
            setNewProductData({ name: '', packageQuantity: 0, price: 0, supplier: '', unit: 'g' });
            loadProducts();
        } catch (error) {
            console.error('Error creating product:', error);
        }
    };

    const handleDelete = async (id: number) => {
        if (confirm('Deletar esta receita?')) {
            try {
                await api.deleteRecipe(id);
                loadRecipes();
            } catch (error) {
                console.error('Error deleting recipe:', error);
            }
        }
    };

    useEffect(() => {
        if (selectedIngredients.length > 0) {
            const cost = calculateTotalCost();
            setFormData(prev => ({ ...prev, cost }));
            if (cost > 0) calculatePricing(cost);
        }
    }, [selectedIngredients]);

    if (loading) return <div style={{ textAlign: 'center', padding: '40px' }}>Carregando...</div>;

    return (
        <div>
            {/* Header */}
            <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', margin: 0 }}>
                            Receitas
                        </h1>
                        <p style={{ color: '#6b7280', marginTop: '4px' }}>
                            Crie receitas selecionando ingredientes e calcule preços automaticamente.
                        </p>
                    </div>
                    <button onClick={() => setShowForm(!showForm)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '18px' }}>+</span>
                        <span>{showForm ? 'Cancelar' : 'Nova Receita'}</span>
                    </button>
                </div>
            </div>

            {/* Recipe Form */}
            {showForm && (
                <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
                    <h3 style={{ marginBottom: '20px', fontSize: '18px', fontWeight: '600' }}>
                        {editingRecipe ? 'Editar Receita' : 'Nova Receita'}
                    </h3>
                    <form onSubmit={handleSubmit}>
                        <div style={{ marginBottom: '20px' }}>
                            <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                Nome da Receita
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                                style={{ width: '100%' }}
                                placeholder="Ex: Bolo de Chocolate"
                            />
                        </div>

                        {/* Ingredients Section */}
                        <div style={{ marginBottom: '20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                <label style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                                    Ingredientes
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setShowProductModal(true)}
                                    style={{ fontSize: '13px', color: '#059669', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                                >
                                    + Adicionar novo ingrediente
                                </button>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '12px', marginBottom: '12px' }}>
                                {selectedIngredients.map((ing) => {
                                    const product = products.find(p => p.id === ing.productId);
                                    return (
                                        <div key={ing.productId} style={{ display: 'contents' }}>
                                            <div style={{ padding: '8px 12px', backgroundColor: '#f9fafb', borderRadius: '6px', fontSize: '14px' }}>
                                                {product?.name}
                                            </div>
                                            <input
                                                type="number"
                                                value={ing.quantity}
                                                onChange={(e) => handleQuantityChange(ing.productId, parseInt(e.target.value))}
                                                placeholder="Quantidade (g)"
                                                style={{ padding: '8px 12px' }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveIngredient(ing.productId)}
                                                className="btn-danger"
                                                style={{ padding: '8px 12px' }}
                                            >
                                                Remover
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            <select
                                onChange={(e) => {
                                    if (e.target.value) {
                                        handleAddIngredient(parseInt(e.target.value));
                                        e.target.value = '';
                                    }
                                }}
                                style={{ width: '100%', padding: '10px 12px' }}
                            >
                                <option value="">Selecione um ingrediente...</option>
                                {products.filter(p => !selectedIngredients.find(i => i.productId === p.id)).map(product => (
                                    <option key={product.id} value={product.id}>
                                        {product.name} - R$ {product.price.toFixed(2)} / {product.packageQuantity}g
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Pricing Display */}
                        {pricing && selectedIngredients.length > 0 && (
                            <div style={{ padding: '16px', backgroundColor: '#f0fdf4', borderRadius: '8px', marginBottom: '20px' }}>
                                <h4 style={{ marginBottom: '12px', color: '#059669' }}>Cálculo de Preço</h4>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                                    <div>
                                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Custo Total</div>
                                        <div style={{ fontSize: '18px', fontWeight: '600', color: '#111827' }}>R$ {pricing.cost.toFixed(2)}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Margem (30%)</div>
                                        <div style={{ fontSize: '18px', fontWeight: '600', color: '#111827' }}>R$ {pricing.margin.toFixed(2)}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '12px', color: '#6b7280' }}>Preço Sugerido</div>
                                        <div style={{ fontSize: '20px', fontWeight: '700', color: '#059669' }}>R$ {pricing.suggestedPrice.toFixed(2)}</div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button type="submit" className="btn-primary" disabled={selectedIngredients.length === 0}>
                                {editingRecipe ? 'Atualizar' : 'Criar Receita'}
                            </button>
                            <button type="button" onClick={() => {
                                setShowForm(false);
                                setEditingRecipe(null);
                                setFormData({ name: '', cost: 0 });
                                setSelectedIngredients([]);
                                setPricing(null);
                            }} className="btn-secondary">
                                Cancelar
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Product Modal */}
            {showProductModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        backgroundColor: 'white',
                        padding: '24px',
                        borderRadius: '12px',
                        width: '500px',
                        maxWidth: '90%'
                    }}>
                        <h3 style={{ marginBottom: '20px', fontSize: '18px', fontWeight: '600' }}>
                            Adicionar Novo Ingrediente
                        </h3>
                        <form onSubmit={handleCreateProduct}>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Nome</label>
                                <input
                                    type="text"
                                    value={newProductData.name}
                                    onChange={(e) => setNewProductData({ ...newProductData, name: e.target.value })}
                                    required
                                    style={{ width: '100%' }}
                                    placeholder="Ex: Farinha de Trigo"
                                />
                            </div>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Quantidade</label>
                                <input
                                    type="number"
                                    value={newProductData.packageQuantity}
                                    onChange={(e) => setNewProductData({ ...newProductData, packageQuantity: parseInt(e.target.value) })}
                                    required
                                    style={{ width: '100%' }}
                                />
                            </div>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Unidade</label>
                                <select
                                    value={newProductData.unit}
                                    onChange={(e) => setNewProductData({ ...newProductData, unit: e.target.value })}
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
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Preço (R$)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={newProductData.price}
                                    onChange={(e) => setNewProductData({ ...newProductData, price: parseFloat(e.target.value) })}
                                    required
                                    style={{ width: '100%' }}
                                />
                            </div>
                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Fornecedor</label>
                                <input
                                    type="text"
                                    value={newProductData.supplier}
                                    onChange={(e) => setNewProductData({ ...newProductData, supplier: e.target.value })}
                                    style={{ width: '100%' }}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button type="submit" className="btn-primary">Salvar</button>
                                <button type="button" onClick={() => {
                                    setShowProductModal(false);
                                    setNewProductData({ name: '', packageQuantity: 0, price: 0, supplier: '', unit: 'g' });
                                }} className="btn-secondary">
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Recipes Table */}
            <div style={{ backgroundColor: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
                <table style={{ width: '100%' }}>
                    <thead style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                        <tr>
                            <th style={{ padding: '16px', textAlign: 'left' }}>RECEITA</th>
                            <th style={{ padding: '16px', textAlign: 'left' }}>CUSTO</th>
                            <th style={{ padding: '16px', textAlign: 'left' }}>PREÇO SUGERIDO</th>
                            <th style={{ padding: '16px', textAlign: 'right' }}>AÇÕES</th>
                        </tr>
                    </thead>
                    <tbody>
                        {recipes.length === 0 ? (
                            <tr>
                                <td colSpan={4} style={{ padding: '40px', textAlign: 'center', color: '#9ca3af' }}>
                                    Nenhuma receita cadastrada
                                </td>
                            </tr>
                        ) : (
                            recipes.map((recipe) => (
                                <tr key={recipe.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                                    <td style={{ padding: '16px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{
                                                width: '40px',
                                                height: '40px',
                                                borderRadius: '8px',
                                                backgroundColor: '#fef3c7',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '20px'
                                            }}>
                                                🍰
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: '500', color: '#111827' }}>{recipe.name}</div>
                                                <div style={{ fontSize: '13px', color: '#6b7280' }}>ID: {recipe.id}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '16px' }}>
                                        <div style={{ fontWeight: '600', color: '#ef4444', fontSize: '15px' }}>
                                            R$ {recipe.cost.toFixed(2)}
                                        </div>
                                    </td>
                                    <td style={{ padding: '16px' }}>
                                        <div style={{ fontWeight: '600', color: '#059669', fontSize: '15px' }}>
                                            R$ {(recipe.cost * 1.3).toFixed(2)}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#9ca3af' }}>Margem 30%</div>
                                    </td>
                                    <td style={{ padding: '16px', textAlign: 'right' }}>
                                        <button onClick={() => handleDelete(recipe.id)} className="btn-danger">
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

export default Recipes;
