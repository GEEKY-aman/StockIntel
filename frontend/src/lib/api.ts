/**
 * API client for the Smart Billing & Stock Intelligence System.
 *
 * All methods return typed promises. Errors throw with descriptive messages.
 * In development, the Vite dev server proxies /api to http://localhost:8000.
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Product {
  id: string;
  name: string;
  barcode: string;
  price: number;
  stock: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  supplier: string;
}

export interface Customer {
  id: string;
  name: string;
  contact: string;
  spend: number;
  lastOrder: string;
  risk: 'low' | 'medium' | 'high';
  riskReason?: string;
}

export interface InvoiceItemPayload {
  product_id?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface InvoiceItem extends InvoiceItemPayload {
  id: string;
  line_total: number;
}

export interface Invoice {
  id: string;
  customer_name: string;
  total_amount: number;
  status: 'pending' | 'paid';
  created_at: string;
  items: InvoiceItem[];
}

export interface DashboardStats {
  total_revenue: number;
  total_products: number;
  low_stock_count: number;
  active_invoices: number;
}

export interface RevenueDataPoint {
  name: string;
  revenue: number;
}

export interface StockDataPoint {
  name: string;
  count: number;
}

export interface CreateInvoicePayload {
  customer_name: string;
  status?: string;
  payment_method?: string;
  items: InvoiceItemPayload[];
}

export interface StoreProfile {
  shop_name: string;
  address: string;
  phone: string;
}

export interface StockForecast {
  product_id: string;
  product_name: string;
  current_stock: number;
  daily_sell_rate: number;
  days_remaining: number;
  total_sold: number;
  risk: 'critical' | 'warning' | 'healthy';
  recommendation: string;
}

// ─── API Client ──────────────────────────────────────────────────────────────

let getUserId: (() => string | null | undefined) | null = null;

export const setAuthContext = (userIdGetter: () => string | null | undefined) => {
  getUserId = userIdGetter;
};

const API_BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  
  if (getUserId) {
    const userId = getUserId();
    if (userId) {
      headers['X-User-Id'] = userId;
    }
  }

  const { headers: optHeaders, ...restOptions } = options || {};

  const fullUrl = `${API_BASE}${url}`;
  console.log(`[API Request] fetching: ${fullUrl}`);
  
  const res = await fetch(fullUrl, {
    headers: { ...headers, ...(optHeaders as Record<string, string>) },
    ...restOptions,
  });

  const contentType = res.headers.get('content-type');
  console.log(`[API Response] ${fullUrl} status: ${res.status} type: ${contentType}`);
  
  // If we get HTML back (likely a 404 or Vite fallback), don't try to parse as JSON
  if (contentType && !contentType.includes('application/json')) {
    const text = await res.text();
    console.error(`Unexpected response from ${fullUrl}:`, text.substring(0, 300));
    throw new Error(`Server returned HTML instead of JSON (${res.status} ${res.statusText}). Likely a proxy or 404 issue.`);
  }

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }

  return data as T;
}

export const api = {
  // Products
  getProducts: () => request<Product[]>('/products'),
  addProduct: (data: Omit<Product, 'id'>) =>
    request<Product>('/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: string, data: Partial<Omit<Product, 'id'>>) =>
    request<Product>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Customers
  getCustomers: () => request<Customer[]>('/customers'),
  addCustomer: (data: Omit<Customer, 'id'>) =>
    request<Customer>('/customers', { method: 'POST', body: JSON.stringify(data) }),

  // Invoices
  getInvoices: () => request<Invoice[]>('/invoices'),
  createInvoice: (data: CreateInvoicePayload) =>
    request<Invoice>('/invoices', { method: 'POST', body: JSON.stringify(data) }),

  // Dashboard
  getDashboardStats: () => request<DashboardStats>('/dashboard/stats'),

  // Analytics
  getRevenueAnalytics: () => request<RevenueDataPoint[]>('/analytics/revenue'),
  getStockAnalytics: () => request<StockDataPoint[]>('/analytics/stock'),
  getStockForecast: () => request<StockForecast[]>('/analytics/forecast'),

  // Settings
  getSettings: () => request<StoreProfile>('/settings'),
  updateSettings: (data: Partial<StoreProfile>) => request<StoreProfile>('/settings', { method: 'POST', body: JSON.stringify(data) }),
};
