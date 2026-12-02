const API_BASE_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:5005'}/api`;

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
        return this.request<any[]>('/dashboard/financial');
    }

    async getTopSellingProducts() {
        return this.request<any[]>('/dashboard/top-products');
    }

    // Products
    async getProducts() {
        return this.request<any[]>('/products');
    }

    async createProduct(data: any) {
        return this.request<number>('/products', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateProduct(id: number, data: any) {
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
        return this.request<any[]>('/orders');
    }

    async createOrder(data: any) {
        return this.request<number>('/orders', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateOrder(id: number, data: any) {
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
        return this.request<any[]>('/recipes');
    }

    async createRecipe(data: any) {
        return this.request<number>('/recipes', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateRecipe(id: number, data: any) {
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
        return this.request<any>('/recipes/calculate-pricing', {
            method: 'POST',
            body: JSON.stringify({ cost, desiredMarginPercentage: marginPercentage }),
        });
    }

    // Clients
    async getClients() {
        return this.request<any[]>('/clients');
    }

    async createClient(data: any) {
        return this.request<number>('/clients', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateClient(id: number, data: any) {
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
