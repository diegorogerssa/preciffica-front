const API_BASE_URL = import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : (import.meta.env.PROD ? '/api' : 'http://localhost:5005/api');

export const ACCESS_TOKEN_KEY = 'preciffica_access_token';
export const REFRESH_TOKEN_KEY = 'preciffica_refresh_token';
export const AUTH_EXPIRED_EVENT = 'preciffica:auth-expired';

export type StoreCheckoutFieldType =
    | 'text'
    | 'textarea'
    | 'number'
    | 'date'
    | 'select'
    | 'radio'
    | 'checkbox';

export interface RecipePriceHistoryItem {
    id: number;
    recipeId: number;
    cost: number;
    suggestedPrice: number;
    suggestedPlatformPrice: number;
    recordedAt: string;
    reason: string;
}

export interface StoreCheckoutField {
    id: string;
    label: string;
    type: StoreCheckoutFieldType;
    placeholder?: string | null;
    required: boolean;
    options: string[];
}

export type StoreBannerMode = 'custom' | 'recipe' | 'featured-carousel';

export interface StoreCustomColors {
    pageBg: string;
    cardBg: string;
    primary: string;
    accent: string;
    text: string;
}

export interface StoreCategory {
    id: number;
    name: string;
    iconKey?: string | null;
    imageUrl?: string | null;
    imagePublicId?: string | null;
    sortOrder: number;
}

export interface PublicCatalogCategory {
    name: string;
    iconKey?: string | null;
    imageUrl?: string | null;
}

export interface AuthUser {
    id: number;
    username: string;
    email: string;
    displayName?: string | null;
    avatarUrl?: string | null;
    emailVerified?: boolean;
    onboardingCompleted?: boolean;
    catalogEnabled?: boolean;
    storeName?: string | null;
    storeBio?: string | null;
    storeWhatsApp?: string | null;
    storeLogoUrl?: string | null;
    storeLogoPublicId?: string | null;
    storeBannerTitle?: string | null;
    storeBannerSubtitle?: string | null;
    storeBannerImageUrl?: string | null;
    storeBannerImagePublicId?: string | null;
    storePromoTitle?: string | null;
    storePromoSubtitle?: string | null;
    storeTheme?: string | null;
    storeCustomColors?: StoreCustomColors | null;
    storeAllCategoryImageUrl?: string | null;
    storeAllCategoryImagePublicId?: string | null;
    storeAllCategoryIconKey?: string | null;
    storeAnnouncementBar?: string | null;
    storeBannerMode?: StoreBannerMode | null;
    storeBannerRecipeId?: number | null;
    showBanner?: boolean;
    showFeaturedSection?: boolean;
    showBestSellerBadge?: boolean;
    showWeightAndYield?: boolean;
    showProductQuestionButton?: boolean;
    storeWhatsAppGreeting?: string | null;
    storeCheckoutFields?: StoreCheckoutField[];
}

export interface PublicCatalogItem {
    id: number;
    name: string;
    description?: string | null;
    category?: string | null;
    isFeatured?: boolean;
    finalWeight: number;
    yield: number;
    finalPrice: number;
    imageUrl?: string | null;
    imageUrls?: string[];
}

export interface PublicCatalog {
    username: string;
    storeName: string;
    storeBio?: string | null;
    storeWhatsApp?: string | null;
    avatarUrl?: string | null;
    storeLogoUrl?: string | null;
    storeBannerTitle?: string | null;
    storeBannerSubtitle?: string | null;
    storeBannerImageUrl?: string | null;
    storePromoTitle?: string | null;
    storePromoSubtitle?: string | null;
    storeTheme?: string | null;
    storeCustomColors?: StoreCustomColors | null;
    storeAllCategoryImageUrl?: string | null;
    storeAllCategoryIconKey?: string | null;
    storeAnnouncementBar?: string | null;
    storeBannerMode?: StoreBannerMode | null;
    storeBannerRecipeId?: number | null;
    showBanner?: boolean;
    showFeaturedSection?: boolean;
    showBestSellerBadge?: boolean;
    showWeightAndYield?: boolean;
    showProductQuestionButton?: boolean;
    storeWhatsAppGreeting?: string | null;
    categories?: string[];
    categoryDetails?: PublicCatalogCategory[];
    checkoutFields?: StoreCheckoutField[];
    featuredItemIds?: number[];
    bestSellerItemIds?: number[];
    items: PublicCatalogItem[];
}

export interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
    user: AuthUser;
}

export interface UploadedImageResult {
    url: string;
    publicId: string;
}

export interface SpreadsheetCell {
    address: string;
    row: number;
    column: number;
    columnLetter: string;
    textValue?: string | null;
    numericValue?: number | null;
    formattedValue: string;
    isPercentage: boolean;
}

export interface SpreadsheetRow {
    rowNumber: number;
    cells: SpreadsheetCell[];
}

export interface SpreadsheetSheet {
    name: string;
    rowCount: number;
    columnCount: number;
    rows: SpreadsheetRow[];
}

export interface SpreadsheetProductsMapping {
    sheetName: string;
    startRow: number;
    nameColumn?: string | null;
    packageQuantityColumn?: string | null;
    priceColumn?: string | null;
    unitColumn?: string | null;
    supplierColumn?: string | null;
}

export interface SpreadsheetRecipesMapping {
    sheetNames: string[];
    templateSheetName?: string | null;
    nameCell?: string | null;
    useSheetNameAsRecipeName: boolean;
    ingredientsStartRow: number;
    ingredientsEndRow?: number | null;
    ingredientNameColumn?: string | null;
    ingredientQuantityColumn?: string | null;
    fixedCostsCell?: string | null;
    profitCell?: string | null;
    yieldCell?: string | null;
    cardFeeCell?: string | null;
    platformFeeCell?: string | null;
    descriptionCell?: string | null;
    categoryCell?: string | null;
}

export interface SpreadsheetGlobalSettingsMapping {
    sourceSheetName?: string | null;
    companyProfitCell?: string | null;
    salaryProfitCell?: string | null;
    companyProfitPercentage?: number | null;
    salaryProfitPercentage?: number | null;
}

export interface SpreadsheetInspectResult {
    fileName: string;
    detectedTemplate: 'planilha-2025' | 'preciffica-template' | 'custom' | string;
    detectedTemplateLabel: string;
    sheets: SpreadsheetSheet[];
    suggestedMapping: {
        products?: SpreadsheetProductsMapping | null;
        recipes?: SpreadsheetRecipesMapping | null;
        globalSettings?: SpreadsheetGlobalSettingsMapping | null;
    };
}

export interface ImportProductItem {
    name: string;
    packageQuantity: number;
    price: number;
    unit: string;
    unitWeightGrams?: number | null;
    supplier?: string | null;
}

export interface ImportRecipeIngredient {
    productName: string;
    quantityUsed: number;
}

export interface ImportRecipeItem {
    name: string;
    description?: string | null;
    category?: string | null;
    yield: number;
    fixedCostsPercentage: number;
    variableCostsPercentage: number;
    profitPercentage: number;
    cardFeePercentage: number;
    platformFeePercentage: number;
    showInCatalog: boolean;
    ingredients: ImportRecipeIngredient[];
}

export interface ImportGlobalSettings {
    companyProfitPercentage: number;
    salaryProfitPercentage: number;
    defaultProfitPercentage?: number | null;
    defaultYield?: number | null;
    defaultCardFeePercentage?: number | null;
    defaultPlatformFeePercentage?: number | null;
}

export interface ConfirmSpreadsheetImportRequest {
    duplicateProductStrategy: 'skip' | 'updatePrice';
    duplicateRecipeStrategy: 'skip' | 'createCopy';
    products: ImportProductItem[];
    recipes: ImportRecipeItem[];
    globalSettings?: ImportGlobalSettings | null;
}

export interface CsvFieldAlert {
    field: string;
    alertType: 'invalid_number' | 'required_empty' | 'invalid_date' | 'duplicate' | 'nan_value' | string;
    message: string;
    originalValue?: string | null;
}

export interface CsvProductReviewItem {
    rowNumber: number;
    status: 'VALIDO' | 'PENDENTE_REVISAO' | string;
    name?: string | null;
    packageQuantity?: number | null;
    price?: number | null;
    unit: string;
    duplicateGroupKey?: string | null;
    alerts: CsvFieldAlert[];
}

export interface CsvRecipeIngredientReview {
    rowNumber: number;
    status: 'VALIDO' | 'PENDENTE_REVISAO' | string;
    productName?: string | null;
    packageQuantity?: number | null;
    price?: number | null;
    quantityUsed?: number | null;
    cost?: number | null;
    alerts: CsvFieldAlert[];
}

export interface CsvRecipeReviewItem {
    rowNumber: number;
    status: 'VALIDO' | 'PENDENTE_REVISAO' | string;
    name?: string | null;
    yield?: number | null;
    cost?: number | null;
    suggestedPrice?: number | null;
    hasOriginalNaN: boolean;
    duplicateGroupKey?: string | null;
    ingredients: CsvRecipeIngredientReview[];
    alerts: CsvFieldAlert[];
}

export interface CsvCashFlowReviewItem {
    rowNumber: number;
    status: 'VALIDO' | 'PENDENTE_REVISAO' | string;
    month?: string | null;
    date?: string | null;
    originalDateText?: string | null;
    description?: string | null;
    income?: number | null;
    expense?: number | null;
    alerts: CsvFieldAlert[];
}

export interface CashFlowEntry {
    id: number;
    date: string;
    description: string;
    type: 'Entrada' | 'Saida' | string;
    amount: number;
    category?: string | null;
    orderId?: number | null;
    source: 'Manual' | 'Pedido' | 'Importacao' | string;
    createdAt: string;
}

export interface CashFlowMonthSummary {
    month: number;
    monthName: string;
    income: number;
    expense: number;
    balance: number;
}

export interface CashFlowSummary {
    year: number;
    months: CashFlowMonthSummary[];
    totalIncome: number;
    totalExpense: number;
    totalBalance: number;
}

export interface SaveCashFlowEntryPayload {
    date: string;
    description: string;
    type: 'Entrada' | 'Saida';
    amount: number;
    category?: string | null;
    orderId?: number | null;
}

export interface BulkImportCashFlowItem {
    date: string;
    description: string;
    type: 'Entrada' | 'Saida';
    amount: number;
    category?: string | null;
}

export interface CashFlowBulkImportResult {
    importedCount: number;
}

export interface CsvInspectResult {
    fileName: string;
    products: CsvProductReviewItem[];
    recipes: CsvRecipeReviewItem[];
    cashFlowEntries: CsvCashFlowReviewItem[];
    warnings: string[];
    validCount: number;
    pendingCount: number;
}

export interface ConfirmSpreadsheetImportResult {
    productsCreated: number;
    productsUpdated: number;
    productsSkipped: number;
    recipesCreated: number;
    recipesSkipped: number;
    globalSettingsUpdated: boolean;
    warnings: string[];
}

export interface DashboardMetrics {
    totalRevenue: number;
    netProfit: number;
    ordersCount: number;
    marginPercentage: number;
}

function extractApiErrorMessage(payload: unknown, status: number): string {
    if (payload && typeof payload === 'object') {
        const obj = payload as Record<string, unknown>;
        if (typeof obj.message === 'string' && obj.message.trim()) {
            return obj.message.trim();
        }
        if (obj.errors && typeof obj.errors === 'object') {
            const allErrors = Object.values(obj.errors as Record<string, unknown>)
                .flatMap((v) => (Array.isArray(v) ? v : [v]))
                .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
            if (allErrors.some((m) => /Int32|Decimal|could not be converted|overflow/i.test(m))) {
                return 'Um ou mais valores numéricos informados são inválidos ou excedem o limite permitido.';
            }
            if (allErrors.length > 0) {
                return allErrors[0];
            }
        }
        if (typeof obj.detail === 'string' && obj.detail.trim()) {
            return obj.detail.trim();
        }
        if (typeof obj.title === 'string' && obj.title.trim()) {
            if (obj.title.includes('One or more validation errors occurred')) {
                return 'Dados inválidos. Verifique os campos informados e tente novamente.';
            }
            return obj.title.trim();
        }
    }

    if (status === 400) return 'Dados inválidos. Verifique os valores informados.';
    if (status === 404) return 'Registro não encontrado.';
    if (status >= 500) return 'Erro interno no servidor. Tente novamente em instantes.';
    return `Não foi possível concluir a operação (código ${status}).`;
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
    unitWeightGrams?: number | null;
    supplier?: string;
}

export interface BulkDeleteSkippedItem {
    id: number;
    name: string;
    reason: string;
}

export interface BulkDeleteResult {
    deletedCount: number;
    skippedItems: BulkDeleteSkippedItem[];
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

export interface RecipeSubRecipe {
    subRecipeId: number;
    subRecipeName?: string;
    factor: number;
    unitCost?: number;
    cost?: number;
    finalWeight?: number;
}

export interface ExplodedIngredient {
    productId: number;
    productName: string;
    totalQuantity: number;
    unit: string;
    totalCost: number;
}

export interface RecipeImage {
    id?: number;
    url: string;
    publicId?: string;
    sortOrder?: number;
}

export interface Recipe {
    id: number;
    name: string;
    cost: number;
    finalWeight?: number;
    description?: string | null;
    category?: string | null;
    isFeatured?: boolean;
    margin?: number;
    fixedCostsPercentage?: number;
    variableCostsPercentage?: number;
    profitPercentage?: number;
    yield?: number;
    cardFeePercentage?: number;
    platformFeePercentage?: number;
    suggestedPrice?: number;
    suggestedPlatformPrice?: number;
    finalPrice?: number;
    imageUrl?: string | null;
    imagePublicId?: string | null;
    showInCatalog?: boolean;
    isSubRecipe?: boolean;
    currentIngredientsCost?: number;
    hasOutdatedIngredientCost?: boolean;
    totalSold?: number;
    ingredients?: RecipeIngredient[];
    subRecipes?: RecipeSubRecipe[];
    explodedIngredients?: ExplodedIngredient[];
    images?: RecipeImage[];
}

export interface GlobalSettings {
    id?: number;
    defaultProfitPercentage?: number;
    defaultYield?: number;
    defaultCardFeePercentage?: number;
    defaultPlatformFeePercentage?: number;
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

export function getStoredAccessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getStoredRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setStoredTokens(accessToken: string, refreshToken: string) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearStoredTokens() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
}

class ApiService {
    private refreshPromise: Promise<boolean> | null = null;

    private async tryRefreshSession(): Promise<boolean> {
        if (this.refreshPromise) {
            return this.refreshPromise;
        }

        const refreshToken = getStoredRefreshToken();
        if (!refreshToken) {
            return false;
        }

        this.refreshPromise = (async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ refreshToken }),
                });

                const payload = await response.json().catch(() => null);
                if (!response.ok || !payload?.isSuccess || !payload?.data?.accessToken) {
                    clearStoredTokens();
                    window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
                    return false;
                }

                setStoredTokens(payload.data.accessToken, payload.data.refreshToken);
                return true;
            } catch {
                clearStoredTokens();
                window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
                return false;
            } finally {
                this.refreshPromise = null;
            }
        })();

        return this.refreshPromise;
    }

    private isAuthEndpoint(endpoint: string): boolean {
        return (
            endpoint.startsWith('/auth/login') ||
            endpoint.startsWith('/auth/register') ||
            endpoint.startsWith('/auth/refresh') ||
            endpoint.startsWith('/auth/logout')
        );
    }

    private async request<T>(endpoint: string, options?: RequestInit, allowRetry = true): Promise<ApiResponse<T>> {
        const token = getStoredAccessToken();
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            ...(options?.headers as Record<string, string> | undefined),
        };

        if (token && !this.isAuthEndpoint(endpoint)) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });

        if (response.status === 401 && allowRetry && !this.isAuthEndpoint(endpoint)) {
            const refreshed = await this.tryRefreshSession();
            if (refreshed) {
                return this.request<T>(endpoint, options, false);
            }
        }

        const payload = await response.json().catch(() => null);

        if (!response.ok || (payload && payload.isSuccess === false)) {
            throw new Error(extractApiErrorMessage(payload, response.status));
        }

        return payload;
    }

    // Auth
    async login(data: { identifier: string; password: string }) {
        return this.request<AuthResponse>('/auth/login', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async register(data: { username: string; email: string; password: string; displayName?: string }) {
        return this.request<AuthResponse>('/auth/register', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async logout(refreshToken: string) {
        return this.request<boolean>('/auth/logout', {
            method: 'POST',
            body: JSON.stringify({ refreshToken }),
        });
    }

    async getMe() {
        return this.request<AuthUser>('/auth/me');
    }

    async verifyEmail(token: string) {
        return this.request<boolean>('/auth/verify-email', {
            method: 'POST',
            body: JSON.stringify({ token }),
        });
    }

    async resendVerification() {
        return this.request<boolean>('/auth/resend-verification', {
            method: 'POST',
        });
    }

    async forgotPassword(email: string) {
        return this.request<boolean>('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
    }

    async resetPassword(token: string, newPassword: string) {
        return this.request<boolean>('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ token, newPassword }),
        });
    }

    async updateStoreProfile(data: {
        catalogEnabled: boolean;
        storeName?: string | null;
        storeBio?: string | null;
        storeWhatsApp?: string | null;
        storeLogoUrl?: string | null;
        storeLogoPublicId?: string | null;
        storeBannerTitle?: string | null;
        storeBannerSubtitle?: string | null;
        storeBannerImageUrl?: string | null;
        storeBannerImagePublicId?: string | null;
        storePromoTitle?: string | null;
        storePromoSubtitle?: string | null;
        storeTheme?: string | null;
        storeCustomColors?: StoreCustomColors | null;
        storeAllCategoryImageUrl?: string | null;
        storeAllCategoryImagePublicId?: string | null;
        storeAllCategoryIconKey?: string | null;
        storeAnnouncementBar?: string | null;
        storeBannerMode?: StoreBannerMode | null;
        storeBannerRecipeId?: number | null;
        showBanner?: boolean;
        showFeaturedSection?: boolean;
        showBestSellerBadge?: boolean;
        showWeightAndYield?: boolean;
        showProductQuestionButton?: boolean;
        storeWhatsAppGreeting?: string | null;
        storeCheckoutFields?: StoreCheckoutField[];
    }) {
        return this.request<AuthUser>('/auth/store-profile', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async uploadStoreImage(file: File): Promise<ApiResponse<UploadedImageResult>> {
        return this.uploadFile('/auth/store-image', file);
    }

    async updateOnboardingStatus(completed: boolean) {
        return this.request<AuthUser>('/auth/onboarding', {
            method: 'PATCH',
            body: JSON.stringify({ completed }),
        });
    }

    // Store Categories
    async getCategories() {
        return this.request<StoreCategory[]>('/categories');
    }

    async createCategory(data: {
        name: string;
        iconKey?: string | null;
        imageUrl?: string | null;
        imagePublicId?: string | null;
        sortOrder?: number;
    }) {
        return this.request<StoreCategory>('/categories', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateCategory(
        id: number,
        data: {
            name: string;
            iconKey?: string | null;
            imageUrl?: string | null;
            imagePublicId?: string | null;
            sortOrder?: number;
        }
    ) {
        return this.request<StoreCategory>(`/categories/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteCategory(id: number) {
        return this.request<boolean>(`/categories/${id}`, {
            method: 'DELETE',
        });
    }

    async uploadCategoryImage(file: File): Promise<ApiResponse<UploadedImageResult>> {
        return this.uploadFile('/categories/upload-image', file);
    }

    async getPublicCatalog(username: string) {
        const res = await fetch(`${API_BASE_URL}/catalog/${encodeURIComponent(username)}`, {
            headers: { 'Content-Type': 'application/json' },
        });
        const data = (await res.json()) as ApiResponse<PublicCatalog>;
        if (!res.ok) {
            throw new Error(data.message || 'Vitrine não encontrada.');
        }
        return data;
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

    async bulkDeleteProducts(ids: number[]) {
        return this.request<BulkDeleteResult>('/products/bulk-delete', {
            method: 'POST',
            body: JSON.stringify({ ids }),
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

    async getRecipeHistory(id: number) {
        return this.request<RecipePriceHistoryItem[]>(`/recipes/${id}/history`);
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

    async updateRecipeCatalogVisibility(id: number, showInCatalog: boolean) {
        return this.request<boolean>(`/recipes/${id}/catalog-visibility`, {
            method: 'PATCH',
            body: JSON.stringify({ showInCatalog }),
        });
    }

    async deleteRecipe(id: number) {
        return this.request<boolean>(`/recipes/${id}`, {
            method: 'DELETE',
        });
    }

    async bulkDeleteRecipes(ids: number[]) {
        return this.request<BulkDeleteResult>('/recipes/bulk-delete', {
            method: 'POST',
            body: JSON.stringify({ ids }),
        });
    }

    async calculatePricing(cost: number, marginPercentage: number = 30) {
        return this.request<RecipePricingResult>('/recipes/calculate-pricing', {
            method: 'POST',
            body: JSON.stringify({ cost, desiredMarginPercentage: marginPercentage }),
        });
    }

    private async uploadFile(
        endpoint: string,
        file: File,
        allowRetry = true
    ): Promise<ApiResponse<UploadedImageResult>> {
        const formData = new FormData();
        formData.append('file', file);

        const token = getStoredAccessToken();
        const headers: Record<string, string> = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers,
            body: formData,
        });

        if (response.status === 401 && allowRetry) {
            const refreshed = await this.tryRefreshSession();
            if (refreshed) {
                return this.uploadFile(endpoint, file, false);
            }
        }

        const payload = await response.json().catch(() => null);
        if (!response.ok || (payload && payload.isSuccess === false)) {
            throw new Error(extractApiErrorMessage(payload, response.status));
        }
        return payload;
    }

    async uploadRecipeImage(file: File): Promise<ApiResponse<UploadedImageResult>> {
        return this.uploadFile('/recipes/upload-image', file);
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

    async updateSettings(data: {
        defaultProfitPercentage?: number;
        defaultYield?: number;
        defaultCardFeePercentage?: number;
        defaultPlatformFeePercentage?: number;
        companyProfitPercentage: number;
        salaryProfitPercentage: number;
        autoRecalculateRecipeCost?: boolean;
    }) {
        return this.request<boolean>('/settings', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    // Spreadsheet Import
    async inspectSpreadsheet(file: File, allowRetry = true): Promise<ApiResponse<SpreadsheetInspectResult>> {
        const formData = new FormData();
        formData.append('file', file);

        const token = getStoredAccessToken();
        const headers: Record<string, string> = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE_URL}/import/spreadsheet/inspect`, {
            method: 'POST',
            headers,
            body: formData,
        });

        if (response.status === 401 && allowRetry) {
            const refreshed = await this.tryRefreshSession();
            if (refreshed) {
                return this.inspectSpreadsheet(file, false);
            }
        }

        const payload = await response.json().catch(() => null);
        if (!response.ok || (payload && payload.isSuccess === false)) {
            throw new Error(extractApiErrorMessage(payload, response.status));
        }
        return payload;
    }

    async inspectCsv(file: File, allowRetry = true): Promise<ApiResponse<CsvInspectResult>> {
        const formData = new FormData();
        formData.append('file', file);

        const token = getStoredAccessToken();
        const headers: Record<string, string> = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE_URL}/import/spreadsheet/inspect-csv`, {
            method: 'POST',
            headers,
            body: formData,
        });

        if (response.status === 401 && allowRetry) {
            const refreshed = await this.tryRefreshSession();
            if (refreshed) {
                return this.inspectCsv(file, false);
            }
        }

        const payload = await response.json().catch(() => null);
        if (!response.ok || (payload && payload.isSuccess === false)) {
            throw new Error(extractApiErrorMessage(payload, response.status));
        }
        return payload;
    }

    async confirmSpreadsheetImport(payload: ConfirmSpreadsheetImportRequest) {
        return this.request<ConfirmSpreadsheetImportResult>('/import/spreadsheet/confirm', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async downloadSpreadsheetTemplate(allowRetry = true): Promise<void> {
        const token = getStoredAccessToken();
        const headers: Record<string, string> = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE_URL}/import/spreadsheet/template`, {
            method: 'GET',
            headers,
        });

        if (response.status === 401 && allowRetry) {
            const refreshed = await this.tryRefreshSession();
            if (refreshed) {
                return this.downloadSpreadsheetTemplate(false);
            }
        }

        if (!response.ok) {
            throw new Error(`Erro ao baixar planilha modelo (HTTP ${response.status}).`);
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'modelo-preciffica.xlsx';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    }

    // Cash Flow
    async getCashFlowEntries(params?: { year?: number; month?: number; type?: string; search?: string }) {
        const qs = new URLSearchParams();
        if (params?.year) qs.set('year', String(params.year));
        if (params?.month) qs.set('month', String(params.month));
        if (params?.type) qs.set('type', params.type);
        if (params?.search?.trim()) qs.set('search', params.search.trim());
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        return this.request<CashFlowEntry[]>(`/cash-flow${suffix}`);
    }

    async getCashFlowSummary(year: number) {
        return this.request<CashFlowSummary>(`/cash-flow/summary?year=${year}`);
    }

    async createCashFlowEntry(payload: SaveCashFlowEntryPayload) {
        return this.request<number>('/cash-flow', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async updateCashFlowEntry(id: number, payload: SaveCashFlowEntryPayload) {
        return this.request<boolean>(`/cash-flow/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }

    async deleteCashFlowEntry(id: number) {
        return this.request<boolean>(`/cash-flow/${id}`, {
            method: 'DELETE',
        });
    }

    async bulkImportCashFlow(entries: BulkImportCashFlowItem[]) {
        return this.request<CashFlowBulkImportResult>('/cash-flow/bulk-import', {
            method: 'POST',
            body: JSON.stringify({ entries }),
        });
    }
}

export const api = new ApiService();
