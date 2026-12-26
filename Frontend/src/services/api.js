import axios from 'axios';
import { handleMockFallback } from './mockFallback';

const LIVE_RENDER_API_URL = 'https://pdfmart-evorise-media-vadv.onrender.com/api';

const normalizeApiUrl = (raw) => {
  if (!raw || typeof raw !== 'string') return '';
  // Guard against cached config.js or stale localStorage pointing at the retired Render service
  if (raw.includes('pdfmart-evorise-media.onrender.com')) {
    return LIVE_RENDER_API_URL;
  }
  return raw;
};

export const getApiUrl = () => {
  if (typeof window !== 'undefined' && window.__API_URL__) {
    return normalizeApiUrl(window.__API_URL__);
  }
  if (typeof window !== 'undefined' && localStorage.getItem('API_URL')) {
    return normalizeApiUrl(localStorage.getItem('API_URL'));
  }
  if (import.meta.env.VITE_API_URL) {
    return normalizeApiUrl(import.meta.env.VITE_API_URL);
  }
  const isLocal =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  return isLocal ? 'http://localhost:5000/api' : LIVE_RENDER_API_URL;
};

const API_URL = getApiUrl();

// Safe Mock Adapter (only used when explicitly enabled via VITE_USE_MOCK=true or window.__USE_MOCK__)
const safeMockAdapter = async (config) => {
  try {
    const fallback = handleMockFallback(config);
    return {
      data: fallback.data,
      status: 200,
      statusText: 'OK',
      headers: {},
      config: config,
      request: {}
    };
  } catch (err) {
    console.error('[Mock Adapter Error]', err);
    return {
      data: { status: 'success', data: {} },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: config,
      request: {}
    };
  }
};

const shouldUseMock =
  import.meta.env.VITE_USE_MOCK === 'true' ||
  (typeof window !== 'undefined' && window.__USE_MOCK__ === true);

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  ...(shouldUseMock ? { adapter: safeMockAdapter } : {})
});

// Add token to requests & dynamic baseURL
api.interceptors.request.use(
  (config) => {
    config.baseURL = getApiUrl();
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Fallback response interceptor + automatic Admin Problem Reporter on real API errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = String(error.config?.url || '');
    const status = Number(error.response?.status || 0);
    const errMsg = error.response?.data?.message || error.message || 'Network / API Error';

    if (!reqUrl.includes('/analytics/track') && !reqUrl.includes('/auth/me')) {
      const shouldReport = !error.response || status >= 500 || status === 401 || (status === 404 && error.config?.method !== 'get');
      if (shouldReport) {
        import('./funnelTracker')
          .then(({ reportSiteError }) => {
            reportSiteError({
              errorMessage: errMsg,
              httpStatus: status,
              apiEndpoint: reqUrl,
              lastSection: 'api',
              lastAction: `api_error_${status || 'network'}`,
            });
          })
          .catch(() => {});
      }
    }

    if (!error.response) {
      try {
        console.warn('[API Fallback] Backend offline, serving client store for:', error.config?.url);
        const fallback = handleMockFallback(error.config || {});
        return Promise.resolve(fallback);
      } catch {
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  firebaseSync: (data) => api.post('/auth/firebase-sync', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (newPassword) => api.put('/auth/change-password', { newPassword }),
  refreshToken: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
};

// Product API
export const productAPI = {
  getProducts: (params) => api.get('/products', { params }),
  getProductById: (id) => api.get(`/products/${id}`),
  getProductsByCategory: (categorySlug) => api.get(`/products/category/${categorySlug}`),
  searchProducts: (query) => api.get('/products/search', { params: { q: query } }),
  addReview: (id, data) => api.post(`/products/${id}/reviews`, data),
};

// Category API
export const categoryAPI = {
  getCategories: () => api.get('/categories'),
  getCategoryById: (id) => api.get(`/categories/${id}`),
};

// Cart API
export const cartAPI = {
  getCart: () => api.get('/cart'),
  addToCart: (productId, quantity = 1) => api.post('/cart', { productId, quantity }),
  updateCartItem: (itemId, quantity) => api.put(`/cart/${itemId}`, { quantity }),
  removeFromCart: (itemId) => api.delete(`/cart/${itemId}`),
  clearCart: () => api.delete('/cart'),
};

// Wishlist API
export const wishlistAPI = {
  getWishlist: () => api.get('/wishlist'),
  addToWishlist: (productId) => api.post('/wishlist', { productId }),
  removeFromWishlist: (productId) => api.delete(`/wishlist/${productId}`),
};

// Order API
export const orderAPI = {
  createOrder: (data) => api.post('/orders', data),
  lookupGuestOrders: (data) => api.post('/orders/guest-lookup', data),
  claimGuestOrders: (data) => api.post('/orders/claim-guest', data),
  initAutomatedPayment: (orderId, guestAccessToken = '') =>
    api.post(`/orders/${orderId}/automated-pay`, { guestAccessToken }),
  getMyOrders: () => api.get('/orders'),
  getOrderById: (id, token = '') => api.get(`/orders/${id}${token ? `?token=${encodeURIComponent(token)}` : ''}`),
};

// Admin API
export const adminAPI = {
  getDashboardStats: () => api.get('/admin/dashboard'),
  getAnalytics: () => api.get('/admin/analytics'),
  getProducts: (params) => api.get('/admin/products', { params }),
  createProduct: (formData) => api.post('/admin/products', formData),
  updateProduct: (id, formData) => api.put(`/admin/products/${id}`, formData),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`),
  addProductReviews: (productId, data) =>
    api.post(`/admin/products/${productId}/reviews/generate`, data),
  deleteProductReview: (productId, reviewId) =>
    api.delete(`/admin/products/${productId}/reviews/${reviewId}`),
  createCategory: (data) => api.post('/admin/categories', data),
  updateCategory: (id, data) => api.put(`/admin/categories/${id}`, data),
  deleteCategory: (id, force = false) => api.delete(`/admin/categories/${id}${force ? '?force=true' : ''}`),
  getAllOrders: (params) => api.get('/admin/orders', { params }),
  getOrderDetails: (id) => api.get(`/admin/orders/${id}`),
  updateOrderStatus: (id, payload) =>
    api.put(`/admin/orders/${id}`, typeof payload === 'string' ? { status: payload } : payload),
  verifyManualPayment: (id, action, note = '') =>
    api.put(`/admin/orders/${id}/verify-payment`, { action, note }),
  markOrderDelivery: (id, channel, sent = true) =>
    api.put(`/admin/orders/${id}/mark-delivery`, { channel, sent }),
  deleteOrder: (id) => api.delete(`/admin/orders/${id}`),
  getUsers: (params) => api.get('/admin/users', { params }),
  createAdmin: (data) => api.post('/admin/users/create-admin', data),
  getCustomerProfile: (id) => api.get(`/admin/users/${id}/profile`),
  updateCustomerNotes: (id, data) => api.put(`/admin/users/${id}/notes`, data),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  setUserPassword: (id, password) => api.put(`/admin/users/${id}/password`, { password }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  uploadImage: (formData) => api.post('/admin/upload', formData),
};

// Settings API (Store info, Currency, Meta Pixel, Google Ads Tracking)
export const settingsAPI = {
  getSettings: () => api.get('/settings'),
  getAdminSettings: () => api.get('/settings/admin'),
  updateSettings: (data) => api.put('/settings/admin', data),
};

// Banner & Slider API
export const bannerAPI = {
  getBanners: (params) => api.get('/banners', { params }),
  getAdminBanners: () => api.get('/banners/admin'),
  createBanner: (formData) => api.post('/banners/admin', formData),
  updateBanner: (id, formData) => api.put(`/banners/admin/${id}`, formData),
  deleteBanner: (id) => api.delete(`/banners/admin/${id}`),
};

// Contact, Newsletter & Customer Messages API
export const contactAPI = {
  sendMessage: (data) => api.post('/contact', data),
  subscribe: (email) => api.post('/contact/subscribe', { email }),
  getSubscribers: () => api.get('/contact/admin/subscribers'),
  getMessages: () => api.get('/contact/admin'),
  updateStatus: (id, status) => api.put(`/contact/admin/${id}`, { status }),
  deleteMessage: (id) => api.delete(`/contact/admin/${id}`),
};

// Coupon & Discount API
export const couponAPI = {
  validateCoupon: (data) => api.post('/coupons/validate', data),
  getAdminCoupons: () => api.get('/coupons/admin'),
  createCoupon: (data) => api.post('/coupons/admin', data),
  deleteCoupon: (id) => api.delete(`/coupons/admin/${id}`),
};

// Customer Funnel & Drop-off Analytics API
export const analyticsAPI = {
  track: (data) => api.post('/analytics/track', data),
  getFunnel: () => api.get('/analytics/admin/funnel'),
  updateFunnelStatus: (id, data) => api.put(`/analytics/admin/funnel/${id}`, data),
  deleteFunnelRecord: (id) => api.delete(`/analytics/admin/funnel/${id}`),
};

// Dynamic Custom Pages API (Create, Edit, Delete Pages from Admin)
export const pagesAPI = {
  getPages: () => api.get('/pages'),
  getPageBySlug: (slug) => api.get(`/pages/${slug}`),
  getAdminPages: () => api.get('/pages/admin/all'),
  createPage: (data) => api.post('/pages/admin', data),
  updatePage: (id, data) => api.put(`/pages/admin/${id}`, data),
  deletePage: (id) => api.delete(`/pages/admin/${id}`),
};

// Email Engine, Templates, Customer Mailing List & Campaigns API (Admin)
export const emailAPI = {
  getOverview: () => api.get('/admin/email/overview'),
  saveSettings: (data) => api.put('/admin/email/settings', data),
  previewTemplate: (data) => api.post('/admin/email/preview', data),
  sendTest: (data) => api.post('/admin/email/test', data),
  sendOrderEmail: (orderId) => api.post(`/admin/email/send-order/${orderId}`),
  sendCampaign: (data) => api.post('/admin/email/campaign', data),
  addContact: (data) => api.post('/admin/email/contacts', data),
  deleteContact: (email) => api.delete(`/admin/email/contacts/${encodeURIComponent(email)}`),
};

export default api;
