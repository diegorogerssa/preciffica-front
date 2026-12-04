const API_BASE_URL = import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : (import.meta.env.PROD ? '/api' : 'http://localhost:5005/api');

export interface DashboardMetrics {
    totalRevenue: number;
    netProfit: number;
    ordersCount: number;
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

export interface PriceHistoryItem {
    id: number;
    price: number;
    purchaseDate: string;
    supplier: string;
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
    finalWeight?: number;
    description?: string | null;
    margin?: number;
    fixedCostsPercentage?: number;
    variableCostsPercentage?: number;
    cardFeePercentage?: number;
    platformFeePercentage?: number;
    suggestedPrice?: number;
    suggestedPlatformPrice?: number;
    finalPrice?: number;
    imageUrl?: string | null;
    currentIngredientsCost?: number;
    hasOutdatedIngredientCost?: boolean;
    ingredients?: RecipeIngredient[];
}

export interface GlobalSettings {
    id?: number;
    companyProfitPercentage: number;
    salaryProfitPercentage: number;
    autoRecalculateRecipeCost?: boolean;
}

export interface OrderItem {
    recipeId: number;
    recipeName?: string;
    quantity: number;
    unitPrice?: number;
    unitCost?: number;
    subtotal?: number;
}

export interface Order {
    id: number;
    clientId: number;
    clientName?: string;
    clientPhone?: string | null;
    clientLocation?: string | null;
    recipeId: number;
    itemsSummary?: string;
    date: string;
    status?: string;
    saleType?: string;
    deliveryFee?: number;
    platformFeeAmount?: number;
    cardFee?: number;
    totalValue: number;
    netProfit: number;
    companyProfit?: number;
    salaryProfit?: number;
    items?: OrderItem[];
}

export interface OrderPayload {
    clientId: number;
    recipeId?: number;
    items: { recipeId: number; quantity: number }[];
    saleType: string;
    deliveryFee: number;
    date: string;
    status?: string;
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
    label: string;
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
    async getDashboardSummary(days?: number) {
        const qs = days ? `?days=${days}` : '';
        return this.request<DashboardMetrics>(`/dashboard/summary${qs}`);
    }

    async getFinancialPerformance(days: number = 7) {
        return this.request<FinancialPerformance[]>(`/dashboard/financial?days=${days}`);
    }

    async getTopSellingProducts(days?: number) {
        const qs = days ? `?days=${days}` : '';
        return this.request<TopSellingProduct[]>(`/dashboard/top-products${qs}`);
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

    async getProductPriceHistory(id: number) {
        return this.request<PriceHistoryItem[]>(`/products/${id}/price-history`);
    }

    async addProductPurchase(id: number, data: { price: number; supplier: string; purchaseDate: string }) {
        return this.request<boolean>(`/products/${id}/purchases`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    // Orders
    async getOrders(filters?: { status?: string; clientId?: number; startDate?: string; endDate?: string }) {
        const params = new URLSearchParams();
        if (filters?.status) params.set('status', filters.status);
        if (filters?.clientId) params.set('clientId', String(filters.clientId));
        if (filters?.startDate) params.set('startDate', filters.startDate);
        if (filters?.endDate) params.set('endDate', filters.endDate);
        const qs = params.toString() ? `?${params.toString()}` : '';
        return this.request<Order[]>(`/orders${qs}`);
    }

    async getOrderById(id: number) {
        return this.request<Order>(`/orders/${id}`);
    }

    async createOrder(data: OrderPayload) {
        return this.request<number>('/orders', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateOrder(id: number, data: OrderPayload) {
        return this.request<boolean>(`/orders/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async updateOrderStatus(id: number, status: string) {
        return this.request<boolean>(`/orders/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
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

    async getRecipeById(id: number) {
        return this.request<Recipe>(`/recipes/${id}`);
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

    async getClientOrders(id: number) {
        return this.request<Order[]>(`/clients/${id}/orders`);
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
        return this.request<GlobalSettings>('/settings');
    }

    async updateSettings(data: { companyProfitPercentage: number; salaryProfitPercentage: number; autoRecalculateRecipeCost?: boolean }) {
        return this.request<boolean>('/settings', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }
}

export const api = new ApiService();
