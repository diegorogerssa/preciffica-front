const API_BASE_URL = import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : (import.meta.env.PROD ? '/api' : 'http://localhost:5005/api');

export interface DashboardMetrics {
    totalRevenue: number;
    netProfit: number;
    ordersCount: number;
    stockAlertsCount: number;
    marginPercentage: number;
}

export interface ApiResponse<T> {
    data: T;
    isSuccess: boolean;
    message: string;
}

export interface Product {
    id: number;
    name: string;
    packageQuantity: number;
    price: number;
    unit?: string;
    supplier?: string;
}

export interface RecipeIngredient {
    productId: number;
    productName?: string;
    quantity: number;
    unit?: string;
    cost?: number;
}

export interface Recipe {
    id: number;
    name: string;
    cost: number;
    suggestedPrice?: number;
    finalPrice?: number;
    imageUrl?: string;
    ingredients?: RecipeIngredient[];
}

export interface Order {
    id: number;
    clientId: number;
    clientName?: string;
    recipeId: number;
    itemsSummary?: string;
    date: string;
    status?: string;
    totalValue: number;
    netProfit: number;
}

export interface Client {
    id: number;
    name: string;
    email: string;
    phone: string;
    location: string;
    registrationYear?: number;
}

export interface FinancialPerformance {
    month: string;
    revenue: number;
    expenses: number;
    profit: number;
}

export interface TopSellingProduct {
    name: string;
    quantity: number;
    revenue: number;
}

export interface RecipePricingResult {
    cost: number;
    margin: number;
    suggestedPrice: number;
    marginPercentage: number;
}

class ApiService {
    private async request<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options?.headers,
            },
        });

        const payload = await response.json().catch(() => null);

        if (!response.ok || (payload && payload.isSuccess === false)) {
            throw new Error(payload?.message || `HTTP error! status: ${response.status}`);
        }

        return payload;
    }

    // Dashboard
    async getDashboardSummary() {
        return this.request<DashboardMetrics>('/dashboard/summary');
    }

    async getFinancialPerformance() {
        return this.request<FinancialPerformance[]>('/dashboard/financial');
    }

    async getTopSellingProducts() {
        return this.request<TopSellingProduct[]>('/dashboard/top-products');
    }

    // Products
    async getProducts() {
        return this.request<Product[]>('/products');
    }

    async createProduct(data: Partial<Product>) {
        return this.request<number>('/products', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateProduct(id: number, data: Partial<Product>) {
        return this.request<boolean>(`/products/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteProduct(id: number) {
        return this.request<boolean>(`/products/${id}`, {
            method: 'DELETE',
        });
    }

    // Orders
    async getOrders() {
        return this.request<Order[]>('/orders');
    }

    async createOrder(data: Partial<Order>) {
        return this.request<number>('/orders', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateOrder(id: number, data: Partial<Order>) {
        return this.request<boolean>(`/orders/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteOrder(id: number) {
        return this.request<boolean>(`/orders/${id}`, {
            method: 'DELETE',
        });
    }

    // Recipes
    async getRecipes() {
        return this.request<Recipe[]>('/recipes');
    }

    async createRecipe(data: Partial<Recipe>) {
        return this.request<number>('/recipes', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateRecipe(id: number, data: Partial<Recipe>) {
        return this.request<boolean>(`/recipes/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteRecipe(id: number) {
        return this.request<boolean>(`/recipes/${id}`, {
            method: 'DELETE',
        });
    }

    async calculatePricing(cost: number, marginPercentage: number = 30) {
        return this.request<RecipePricingResult>('/recipes/calculate-pricing', {
            method: 'POST',
            body: JSON.stringify({ cost, desiredMarginPercentage: marginPercentage }),
        });
    }

    async uploadRecipeImage(file: File): Promise<ApiResponse<string>> {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`${API_BASE_URL}/recipes/upload-image`, {
            method: 'POST',
            body: formData,
        });

        const payload = await response.json().catch(() => null);
        if (!response.ok || (payload && payload.isSuccess === false)) {
            throw new Error(payload?.message || `HTTP error! status: ${response.status}`);
        }
        return payload;
    }

    // Clients
    async getClients() {
        return this.request<Client[]>('/clients');
    }

    async createClient(data: Partial<Client>) {
        return this.request<number>('/clients', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateClient(id: number, data: Partial<Client>) {
        return this.request<boolean>(`/clients/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteClient(id: number) {
        return this.request<boolean>(`/clients/${id}`, {
            method: 'DELETE',
        });
    }

    // Settings
    async getSettings() {
        return this.request<{ id?: number; companyProfitPercentage: number; salaryProfitPercentage: number }>('/settings');
    }

    async updateSettings(data: { companyProfitPercentage: number; salaryProfitPercentage: number }) {
        return this.request<boolean>('/settings', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }
}

export const api = new ApiService();
