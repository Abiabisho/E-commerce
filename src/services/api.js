// ======================== API SERVICE LAYER ========================
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// ── Request interceptor: attach JWT ──
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: auto-refresh expired tokens ──
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          localStorage.setItem('accessToken', data.data.accessToken);
          localStorage.setItem('refreshToken', data.data.refreshToken);
          originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          window.dispatchEvent(new Event('auth:logout'));
        }
      }
    }
    return Promise.reject(error);
  }
);

// ══════════════ AUTH ══════════════
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post(`/auth/reset-password/${token}`, { password }),
};

// ══════════════ USERS ══════════════
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  completeWizard: (data) => api.put('/users/wizard', data),
  getWizardStatus: () => api.get('/users/wizard-status'),
  getAddresses: () => api.get('/users/addresses'),
  addAddress: (data) => api.post('/users/addresses', data),
  updateAddress: (id, data) => api.put(`/users/addresses/${id}`, data),
  deleteAddress: (id) => api.delete(`/users/addresses/${id}`),
  changePassword: (data) => api.put('/users/change-password', data),
  deleteAccount: () => api.delete('/users/account'),
  reportSeller: (data) => api.post('/users/report-seller', data),
};

// ══════════════ PRODUCTS ══════════════
export const productAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

// ══════════════ CATEGORIES ══════════════
export const categoryAPI = {
  getAll: () => api.get('/categories'),
};

// ══════════════ SELLERS ══════════════
export const sellerAPI = {
  getAll: (params) => api.get('/sellers', { params }),
  getById: (id) => api.get(`/sellers/${id}`),
  getProducts: (id, params) => api.get(`/sellers/${id}/products`, { params }),
};

// ══════════════ REVIEWS ══════════════
export const reviewAPI = {
  getByProduct: (productId, params) => api.get(`/reviews/${productId}`, { params }),
  create: (productId, data) => api.post(`/reviews/${productId}`, data),
  delete: (id) => api.delete(`/reviews/${id}`),
};

// ══════════════ CART ══════════════
export const cartAPI = {
  get: () => api.get('/cart'),
  addItem: (productId, quantity = 1) => api.post('/cart', { productId, quantity }),
  updateQuantity: (productId, quantity) => api.put(`/cart/${productId}`, { quantity }),
  removeItem: (productId) => api.delete(`/cart/${productId}`),
  clear: () => api.delete('/cart'),
};

// ══════════════ ORDERS ══════════════
export const orderAPI = {
  create: (data) => api.post('/orders', data),
  getAll: (params) => api.get('/orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  track: (id) => api.get(`/orders/${id}/track`),
};

// ══════════════ PAYMENTS ══════════════
export const paymentAPI = {
  initializeChapa: (data) => api.post('/payments/chapa/initialize', data),
  verifyChapa: (txRef) => api.get(`/payments/chapa/verify/${txRef}`),
};

// ══════════════ CHAT ══════════════
export const chatAPI = {
  getConversations: () => api.get('/chat'),
  getMessages: (chatId, params) => api.get(`/chat/${chatId}/messages`, { params }),
  startChat: (data) => api.post('/chat/start', data),
};

// ══════════════ NOTIFICATIONS ══════════════
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

// ══════════════ ADS ══════════════
export const adAPI = {
  apply: (data) => api.post('/ads/apply', data),
  postAd: (formData) => api.post('/ads/post', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getMyListings: () => api.get('/ads/my-listings'),
  updateListing: (id, data) => api.put(`/ads/${id}`, data),
  deleteListing: (id) => api.delete(`/ads/${id}`),
};

// ══════════════ WISHLIST ══════════════
export const wishlistAPI = {
  getAll: () => api.get('/wishlist'),
  add: (productId) => api.post(`/wishlist/${productId}`),
  remove: (productId) => api.delete(`/wishlist/${productId}`),
};

// ══════════════ ADMIN ══════════════
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getOrders: (params) => api.get('/admin/orders', { params }),
  getSellers: () => api.get('/admin/sellers'),
  getReports: () => api.get('/admin/reports'),
  resolveReport: (id, status) => api.put(`/admin/reports/${id}`, { status }),
  deleteReport: (id) => api.delete(`/admin/reports/${id}`),
  updateOrderStatus: (id, data) => api.put(`/orders/${id}/status`, data),
  verifySeller: (id, data) => api.put(`/sellers/${id}/verify`, data),
};

export default api;
