import mockData from '../data/mockData.json';

// Local storage keys
const CART_KEY = 'theme2_cart';
const ORDERS_KEY = 'theme2_orders';
const SETTINGS_KEY = 'theme2_settings';

// Pre-index categories
const categoryMap = new Map();
(mockData.categories || []).forEach(cat => {
  categoryMap.set(cat._id, cat);
  categoryMap.set(cat.slug, cat);
  if (cat.name) categoryMap.set(cat.name.toLowerCase(), cat);
});

// Normalized products with populated category object and guaranteed fallback images
const fallbackImg = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=800&fit=crop";

const normalizedProducts = (mockData.products || []).map(p => {
  let catObj = null;
  if (typeof p.category === 'object' && p.category !== null) {
    catObj = p.category;
  } else if (categoryMap.has(p.category)) {
    catObj = categoryMap.get(p.category);
  } else {
    catObj = { _id: p.category || 'cat_gen', name: 'General', slug: 'general' };
  }

  const images = (p.images && p.images.length > 0) ? p.images : [fallbackImg];

  return {
    ...p,
    category: catObj,
    images: images,
    image: images[0]
  };
});

const defaultRecentOrders = [
  {
    _id: 'EVO-982144',
    user: { name: 'Rahim Chowdhury', email: 'rahim@example.com' },
    totalAmount: 18500,
    status: 'Delivered',
    paymentMethod: 'bKash Online',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    items: [{ product: normalizedProducts[0], quantity: 1, price: 18500 }]
  },
  {
    _id: 'EVO-982145',
    user: { name: 'Ayesha Siddika', email: 'ayesha@example.com' },
    totalAmount: 32000,
    status: 'Processing',
    paymentMethod: 'Cash on Delivery',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    items: [{ product: normalizedProducts[1], quantity: 2, price: 16000 }]
  },
  {
    _id: 'EVO-982146',
    user: { name: 'Tanvir Hassan', email: 'tanvir@example.com' },
    totalAmount: 8500,
    status: 'Shipped',
    paymentMethod: 'Nagad Instant',
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    items: [{ product: normalizedProducts[2], quantity: 1, price: 8500 }]
  }
];

export function handleMockFallback(config) {
  const url = config.url || '';
  const method = (config.method || 'get').toLowerCase();
  const params = config.params || {};

  // 1. Settings
  if (url.includes('/settings')) {
    const saved = localStorage.getItem(SETTINGS_KEY);
    const settings = saved ? JSON.parse(saved) : (mockData.settings || {
      storeName: 'Exclusive Store',
      currency: 'BDT',
      currencySymbol: '৳',
      phone: '+880 1800-EVORISE',
      email: 'support@evorise.com',
      address: 'Dhaka, Bangladesh',
      facebookPixelId: '123456789012345',
      googleAdsId: 'AW-123456789/AbCdEfGhIj',
      enablePixel: true,
      enableGoogleAds: true
    });
    if (method === 'put') {
      try {
        const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        const updated = { ...settings, ...body };
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
        return { data: { status: 'success', settings: updated, data: { settings: updated } } };
      } catch (e) {
        return { data: { status: 'success', settings, data: { settings } } };
      }
    }
    return { data: { status: 'success', settings, data: { settings } } };
  }

  // 2. Categories
  if (url.includes('/categories')) {
    const cats = mockData.categories || [];
    return { data: { status: 'success', categories: cats, data: { categories: cats } } };
  }

  // 3. Banners
  if (url.includes('/banners')) {
    const banners = mockData.banners || [];
    return { data: { status: 'success', banners, data: { banners } } };
  }

  // 4. Products by Category (e.g. /products/category/:slug)
  if (url.includes('/products/category/')) {
    const slug = url.split('/products/category/')[1]?.split('?')[0]?.toLowerCase();
    const filtered = normalizedProducts.filter(p =>
      p.category?.slug?.toLowerCase() === slug ||
      p.category?._id === slug ||
      p.category?.name?.toLowerCase() === slug
    );
    const resultList = filtered.length > 0 ? filtered : normalizedProducts.slice(0, 6);
    return {
      data: {
        status: 'success',
        products: resultList,
        total: resultList.length,
        pagination: { page: 1, limit: 20, total: resultList.length, pages: 1 },
        data: {
          products: resultList,
          total: resultList.length,
          pagination: { page: 1, limit: 20, total: resultList.length, pages: 1 }
        }
      }
    };
  }

  // 5. Products Search & List & Single Product
  if (url.includes('/products')) {
    let prods = [...normalizedProducts];

    // Single product by ID
    const singleMatch = url.match(/\/products\/([a-zA-Z0-9_-]+)$/);
    if (singleMatch && singleMatch[1] && singleMatch[1] !== 'search') {
      const found = prods.find(p => p._id === singleMatch[1] || p.id === singleMatch[1]) || prods[0];
      return {
        data: {
          status: 'success',
          product: found,
          data: { product: found }
        }
      };
    }

    // Filter by category query param
    if (params.category) {
      const catLower = params.category.toLowerCase();
      prods = prods.filter(p =>
        p.category?.slug?.toLowerCase() === catLower ||
        p.category?.name?.toLowerCase() === catLower ||
        p.category?._id === params.category
      );
    }

    // Filter by discount (flash sales)
    if (params.sortBy === 'discount') {
      prods = prods.filter(p => (p.discount || 0) > 0).sort((a, b) => (b.discount || 0) - (a.discount || 0));
    }

    // Filter by rating (best selling)
    if (params.sortBy === 'rating') {
      prods = prods.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    // Search query
    const q = params.q || params.search;
    if (q) {
      const lower = q.toLowerCase();
      prods = prods.filter(p =>
        p.name?.toLowerCase().includes(lower) ||
        p.description?.toLowerCase().includes(lower) ||
        p.category?.name?.toLowerCase().includes(lower)
      );
    }

    const total = prods.length;
    const limit = Number(params.limit) || 12;
    const page = Number(params.page) || 1;
    const pages = Math.max(1, Math.ceil(total / limit));

    if (params.limit) {
      prods = prods.slice((page - 1) * limit, page * limit);
    }

    return {
      data: {
        status: 'success',
        products: prods,
        total: total,
        pagination: { page, limit, total, pages },
        data: {
          products: prods,
          total: total,
          pagination: { page, limit, total, pages }
        }
      }
    };
  }

  // 6. Cart
  if (url.includes('/cart')) {
    let cart = JSON.parse(localStorage.getItem(CART_KEY) || '{"items": [], "totalAmount": 0}');
    if (method === 'post') {
      try {
        const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        const prod = normalizedProducts.find(p => p._id === body.productId) || {
          _id: body.productId,
          name: 'Selected Product',
          price: 1500,
          images: [fallbackImg]
        };
        const existing = cart.items.find(i => (i.product?._id || i.product) === body.productId);
        if (existing) {
          existing.quantity += (body.quantity || 1);
        } else {
          cart.items.push({
            _id: 'item_' + Date.now(),
            product: prod,
            quantity: body.quantity || 1,
            price: prod.price || 1000
          });
        }
        cart.totalAmount = cart.items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
      } catch (e) { }
    } else if (method === 'put') {
      try {
        const idMatch = url.match(/\/cart\/([a-zA-Z0-9_-]+)$/);
        const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        if (idMatch && idMatch[1]) {
          const item = cart.items.find(i => i._id === idMatch[1]);
          if (item) {
            item.quantity = body.quantity || item.quantity;
            if (item.quantity <= 0) {
              cart.items = cart.items.filter(i => i._id !== idMatch[1]);
            }
          }
        }
        cart.totalAmount = cart.items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
      } catch (e) { }
    } else if (method === 'delete') {
      const idMatch = url.match(/\/cart\/([a-zA-Z0-9_-]+)$/);
      if (idMatch && idMatch[1]) {
        cart.items = cart.items.filter(i => i._id !== idMatch[1]);
      } else {
        cart = { items: [], totalAmount: 0 };
      }
      cart.totalAmount = cart.items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    }
    return {
      data: {
        status: 'success',
        cart,
        data: { cart }
      }
    };
  }

  // 7. Orders & Admin Orders
  if (url.includes('/orders') || url.includes('/admin/orders')) {
    let savedOrders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    let allOrders = [...savedOrders, ...defaultRecentOrders];

    if (method === 'post') {
      try {
        const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        const newOrder = {
          _id: 'EVO-' + Math.floor(100000 + Math.random() * 900000),
          ...body,
          status: 'Confirmed',
          createdAt: new Date().toISOString()
        };
        savedOrders.unshift(newOrder);
        localStorage.setItem(ORDERS_KEY, JSON.stringify(savedOrders));
        localStorage.removeItem(CART_KEY);
        return {
          data: {
            status: 'success',
            order: newOrder,
            data: { order: newOrder }
          }
        };
      } catch (e) { }
    }
    return {
      data: {
        status: 'success',
        orders: allOrders,
        data: { orders: allOrders }
      }
    };
  }

  // 8. Auth Mock
  if (url.includes('/auth/me')) {
    const user = {
      _id: 'u_evorise',
      name: 'Evorise VIP Admin',
      email: 'admin@evorise.com',
      role: 'admin'
    };
    return {
      data: {
        status: 'success',
        user,
        data: { user }
      }
    };
  }
  if (url.includes('/auth/login') || url.includes('/auth/signup') || url.includes('/auth/refresh')) {
    const user = {
      _id: 'u_evorise',
      name: 'Evorise VIP Admin',
      email: 'admin@evorise.com',
      role: 'admin'
    };
    return {
      data: {
        status: 'success',
        token: 'mock-jwt-token-evorise',
        refreshToken: 'mock-refresh-token-evorise',
        user,
        data: { user, token: 'mock-jwt-token-evorise' }
      }
    };
  }

  // 9. Admin Dashboard
  if (url.includes('/admin/dashboard')) {
    const stats = {
      totalRevenue: 3450000,
      totalOrders: 142,
      totalProducts: normalizedProducts.length,
      totalUsers: 380
    };
    return {
      data: {
        status: 'success',
        stats,
        recentOrders: defaultRecentOrders,
        data: { stats, recentOrders: defaultRecentOrders }
      }
    };
  }

  // 10. Admin Users
  if (url.includes('/admin/users')) {
    const users = [
      { _id: 'u1', name: 'Evorise VIP Admin', email: 'admin@evorise.com', role: 'admin', createdAt: '2026-10-01' },
      { _id: 'u2', name: 'Tanvir Ahmed', email: 'tanvir@gmail.com', role: 'customer', createdAt: '2026-11-05' },
      { _id: 'u3', name: 'Ayesha Rahman', email: 'ayesha@yahoo.com', role: 'customer', createdAt: '2026-11-10' }
    ];
    return { data: { status: 'success', users, data: { users } } };
  }

  // 11. Contact & Customer Messages
  if (url.includes('/contact')) {
    const messages = [
      { _id: 'm1', name: 'Kamal Hossain', email: 'kamal@gmail.com', message: 'Do you offer bulk delivery inside Chittagong?', status: 'unread', createdAt: '2026-11-16' },
      { _id: 'm2', name: 'Nusrat Jahan', email: 'nusrat@gmail.com', message: 'Can I pay via bKash Merchant account?', status: 'read', createdAt: '2026-11-15' }
    ];
    return { data: { status: 'success', messages, unreadCount: 1, data: { messages, unreadCount: 1 } } };
  }

  // Default empty success fallback
  return { data: { status: 'success', data: {} } };
}
