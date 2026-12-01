import type {
  ActiveOrder,
  AdminDashboardData,
  BootstrapResponse,
  CartItem,
  OrderMode,
  Store,
  UserProfile,
  Voucher,
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text };
  }
  if (!res.ok) {
    const errMsg = (data as { error?: string })?.error || `HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return data as T;
}

export const apiClient = {
  // Public storefront
  bootstrap: () => request<BootstrapResponse>('/bootstrap'),
  listOrders: () => request<{ orders: ActiveOrder[] }>('/orders'),
  validateVoucher: (code: string, subtotal: number) =>
    request<{ valid: boolean; voucher: Voucher }>('/vouchers/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    }),
  createOrder: (
    payload: {
      customer_name: string;
      order_mode: OrderMode;
      voucher_code: string;
      items: CartItem[];
    },
    token?: string
  ) =>
    request<ActiveOrder>(
      '/orders',
      {
        method: 'POST',
        body: JSON.stringify({
          customer_name: payload.customer_name,
          order_mode: payload.order_mode,
          voucher_code: payload.voucher_code,
          items: payload.items.map((it) => ({
            product_id: it.product.id,
            quantity: it.quantity,
            subtitle: it.subtitle,
            note: it.note,
            selected_options: it.selectedOptions,
            unit_price: it.unitPrice,
          })),
        }),
      },
      token
    ),
  payQRIS: (orderId: number) =>
    request<{ ok: boolean; orders: ActiveOrder[] }>(`/orders/${orderId}/pay-qris`, {
      method: 'POST',
    }),

  // Admin auth & management
  adminLogin: (email: string, password: string) =>
    request<{ token: string; admin: { id: number; email: string; name: string; role: string } }>(
      '/admin/login',
      { method: 'POST', body: JSON.stringify({ email, password }) }
    ),
  adminDashboard: (token: string) =>
    request<AdminDashboardData>('/admin/dashboard', {}, token),
  adminUpdateOrderStatus: (token: string, orderId: number, status: string) =>
    request<{ ok: boolean }>(
      `/admin/orders/${orderId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    ),
  adminCreateProduct: (token: string, body: Record<string, unknown>) =>
    request<{ id: number }>('/admin/products', { method: 'POST', body: JSON.stringify(body) }, token),
  adminUpdateProduct: (token: string, id: number, body: Record<string, unknown>) =>
    request<{ ok: boolean }>(`/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token),
  adminDeleteProduct: (token: string, id: number) =>
    request<{ ok: boolean }>(`/admin/products/${id}`, { method: 'DELETE' }, token),

  adminUpsertCategory: (token: string, body: Record<string, unknown>) =>
    request<{ ok?: boolean; id?: number }>(
      '/admin/categories',
      { method: 'POST', body: JSON.stringify(body) },
      token
    ),
  adminDeleteCategory: (token: string, id: number) =>
    request<{ ok: boolean }>(`/admin/categories/${id}`, { method: 'DELETE' }, token),

  adminUpsertVoucher: (token: string, body: Record<string, unknown>) =>
    request<{ ok?: boolean; id?: number }>(
      '/admin/vouchers',
      { method: 'POST', body: JSON.stringify(body) },
      token
    ),
  adminDeleteVoucher: (token: string, id: number | string) =>
    request<{ ok: boolean }>(`/admin/vouchers/${id}`, { method: 'DELETE' }, token),

  adminUpsertPromo: (token: string, body: Record<string, unknown>) =>
    request<{ ok?: boolean; id?: number }>(
      '/admin/promos',
      { method: 'POST', body: JSON.stringify(body) },
      token
    ),
  adminDeletePromo: (token: string, id: number) =>
    request<{ ok: boolean }>(`/admin/promos/${id}`, { method: 'DELETE' }, token),

  adminUpdateStoreSettings: (token: string, store: Partial<Store>, settings: Record<string, string>) =>
    request<{ ok: boolean }>(
      '/admin/store-settings',
      { method: 'PUT', body: JSON.stringify({ store, settings }) },
      token
    ),

  // ── User Auth & Profile ──────────────────────────────────
  userRegister: (name: string, email: string, phone: string, password: string) =>
    request<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password }),
    }),
  userLogin: (identifier: string, password: string) =>
    request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, email: identifier, password }),
    }),
  userForgotPassword: (identifier: string) =>
    request<{
      found?: boolean;
      message: string;
      account_name?: string;
      email?: string;
      masked_email?: string;
      reset_code?: string;
      expires_in?: string;
    }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier, email: identifier }),
    }),
  userResetPassword: (identifier: string, code: string, new_password: string) =>
    request<{ message: string; token?: string; user?: UserProfile }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ identifier, email: identifier, code, new_password }),
    }),
  userMe: (token: string) =>
    request<{ user: UserProfile }>('/auth/me', {}, token),
  userUpdateProfile: (token: string, name: string, phone: string) =>
    request<{ ok: boolean; user: UserProfile }>('/auth/me', {
      method: 'PUT',
      body: JSON.stringify({ name, phone }),
    }, token),
  userMyOrders: (token: string) =>
    request<{ orders: ActiveOrder[] }>('/auth/my-orders', {}, token),
};
