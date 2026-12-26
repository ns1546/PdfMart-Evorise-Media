import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import FunnelEvent from '../models/FunnelEvent.js';
import ContactMessage from '../models/ContactMessage.js';
import EmailLog from '../models/EmailLog.js';
import SiteSetting from '../models/SiteSetting.js';
import upload from '../middleware/upload.js';
import { sendOrderVerifiedEmail, getActiveEmailTransport } from '../services/emailService.js';

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private/Admin
export const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();
    const pendingOrdersCount = await Order.countDocuments({
      status: { $nin: ['cancelled', 'delivered'] },
      $or: [
        { isPaid: false },
        { 'manualPayment.verificationStatus': 'pending' },
      ],
    });
    const totalRevenue = await Order.aggregate([
      { $match: { isPaid: true } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]);

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [recentOrders, settings, dummyPdfProducts, recentEmailFailures, latestEmailLog] = await Promise.all([
      Order.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
      SiteSetting.findOne().lean(),
      Product.countDocuments({
        isActive: true,
        productType: 'digital',
        $or: [
          { digitalFileUrl: { $exists: false } },
          { digitalFileUrl: '' },
          { digitalFileUrl: /dummy\.pdf/i },
        ],
      }),
      EmailLog.countDocuments({ status: 'failed', createdAt: { $gte: since24h } }),
      EmailLog.findOne().sort({ createdAt: -1 }).lean(),
    ]);

    const activeEmailTransport = getActiveEmailTransport(settings || {});
    const systemAlerts = {
      dummyPdfProducts,
      recentEmailFailures,
      lastEmailFailed: latestEmailLog?.status === 'failed',
      lastEmailError: latestEmailLog?.status === 'failed' ? latestEmailLog.error : '',
      activeEmailTransport,
    };

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalProducts,
        totalOrders,
        pendingOrdersCount,
        totalRevenue: totalRevenue[0]?.total || 0,
      },
      systemAlerts,
      recentOrders,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Get all products for Admin with search, filters, sorting, and pagination (thousands-ready)
// @route   GET /api/admin/products
// @access  Private/Admin
export const getAllProductsAdmin = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 25));
    const skip = (page - 1) * limit;
    const search = (req.query.search || '').trim();
    const category = (req.query.category || '').trim();
    const productType = (req.query.productType || '').trim();
    const status = (req.query.status || '').trim();
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    const query = {};
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: regex }, { description: regex }, { brand: regex }];
    }
    if (category) query.category = category;
    if (productType) query.productType = productType;
    if (status === 'active') query.isActive = true;
    if (status === 'hidden') query.isActive = false;

    const allowedSort = ['createdAt', 'price', 'stock', 'name', 'rating', 'discount'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('category', 'name slug icon')
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit),
      Product.countDocuments(query),
    ]);

    res.json({
      success: true,
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Create product
// @route   POST /api/admin/products
// @access  Private/Admin
const HUMAN_REVIEWER_NAMES = [
  'Tariqul Islam', 'Nusrat Jahan', 'Mahmudul Hasan', 'Farhana Akter', 'Sabbir Ahmed',
  'Tasnim Chowdhury', 'Rashedul Karim', 'Sumaiya Rahman', 'Imran Hossain', 'Nadia Sultana',
  'Arifur Rahman', 'Mehedi Hasan', 'Sadia Afrin', 'Tanvir Ahmed', 'Nafisa Tabassum',
  'Rakibul Islam', 'Lamia Akter', 'Fahim Shahriar', 'Zarin Tasnim', 'Ashraful Alam',
  'Munira Khatun', 'Shihab Uddin', 'Jannatul Ferdous', 'Raihan Kabir', 'Ishrat Jahan',
  'Kamrul Hasan', 'Samira Khan', 'Touhidul Islam', 'Maliha Rahman', 'Faisal Mahmud',
];

function buildHumanisticReviews(productName, productType, count = 5) {
  const safeCount = Math.min(50, Math.max(1, parseInt(count) || 1));
  const title = (productName || 'this resource').trim();
  const isDigital = productType === 'digital';

  const digitalTemplates = [
    `Downloaded ${title} right after bKash payment—clean layout and super easy to read on my phone.`,
    `Really well-organized PDF. Worth every taka, saved me hours of searching around.`,
    `Instant download worked smoothly without any hassle. Content inside ${title} is very practical.`,
    `Very helpful and to the point. I opened it on my tablet and everything looks crisp and clear.`,
    `Honestly wasn't expecting it to be this detailed. ${title} is genuinely useful for beginners and pros.`,
    `Quick checkout and got my PDF link right in My Downloads. Great quality from PDFMart.`,
    `Clear explanations and nicely structured pages. Definitely recommending ${title} to my friends.`,
    `Bought this yesterday and already finished half of it. Formatting and examples are top notch.`,
    `Good value for the price. Smooth download and the file opens fast on both mobile and PC.`,
    `Everything promised in the description is included. Very satisfied with ${title}.`,
    `Super clean typography and practical notes. One of the best digital PDFs I've bought recently.`,
    `Simple, actionable, and easy to follow step by step. Glad I picked up ${title}.`,
  ];

  const physicalTemplates = [
    `Received ${title} in great condition. Quality matches the description very well.`,
    `Good value for the price and smooth ordering experience on PDFMart.`,
    `Very satisfied with ${title}. Packaging and finish were both neat.`,
    `Works great so far, delivery was smooth and customer support was helpful.`,
  ];

  const pool = isDigital ? digitalTemplates : physicalTemplates;
  const shuffledNames = [...HUMAN_REVIEWER_NAMES].sort(() => Math.random() - 0.5);
  const shuffledComments = [...pool].sort(() => Math.random() - 0.5);

  const generated = [];
  for (let i = 0; i < safeCount; i++) {
    const daysAgo = Math.floor(Math.random() * 42) + 1;
    const rating = i % 4 === 3 ? 4 : 5;
    const baseComment = shuffledComments[i % shuffledComments.length];
    const suffix =
      i >= shuffledComments.length
        ? ` (Verified order #${1040 + i})`
        : '';
    generated.push({
      userName: shuffledNames[i % shuffledNames.length],
      rating,
      comment: `${baseComment}${suffix}`,
      verifiedPurchase: true,
      createdAt: new Date(Date.now() - daysAgo * 86400 * 1000),
    });
  }
  return generated;
}

function recalculateProductRating(product) {
  const count = product.reviewsList.length;
  const avgRating =
    count > 0
      ? product.reviewsList.reduce((acc, r) => acc + r.rating, 0) / count
      : 0;
  product.reviews = count;
  product.rating = Number(avgRating.toFixed(1));
}

export const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      oldPrice,
      discount,
      category,
      stock,
      rating,
      reviews,
      brand,
      features,
      colors,
    } = req.body;

    // Validate required fields
    if (!name || !description || !price || !category || stock === undefined) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Check if category exists
    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      return res.status(404).json({ message: 'Category not found' });
    }

    // Handle images (both uploaded files and Firebase Storage / external URLs)
    const uploadedImages = req.files ? req.files.map((file) => `/uploads/${file.filename}`) : [];
    let bodyImages = [];
    if (req.body.imageUrls) {
      bodyImages = Array.isArray(req.body.imageUrls)
        ? req.body.imageUrls
        : typeof req.body.imageUrls === 'string'
        ? (() => {
            try {
              const parsed = JSON.parse(req.body.imageUrls);
              return Array.isArray(parsed) ? parsed : [req.body.imageUrls];
            } catch {
              return req.body.imageUrls.split(',').map((s) => s.trim()).filter(Boolean);
            }
          })()
        : [];
    } else if (req.body.images) {
      bodyImages = Array.isArray(req.body.images) ? req.body.images : [req.body.images];
    }
    const images = [...bodyImages, ...uploadedImages];

    const product = await Product.create({
      name,
      description,
      price: parseFloat(price),
      oldPrice: oldPrice ? parseFloat(oldPrice) : undefined,
      costPrice: req.body.costPrice ? parseFloat(req.body.costPrice) : 0,
      productType: req.body.productType === 'digital' ? 'digital' : 'physical',
      digitalFileUrl: req.body.digitalFileUrl || '',
      digitalFileName: req.body.digitalFileName || '',
      digitalInstructions: req.body.digitalInstructions || '',
      discount: discount ? parseFloat(discount) : 0,
      category,
      stock: parseInt(stock),
      rating: 0,
      reviews: 0,
      reviewsList:
        req.body.initialReviewCount && parseInt(req.body.initialReviewCount) > 0
          ? buildHumanisticReviews(name, req.body.productType || 'physical', parseInt(req.body.initialReviewCount))
          : [],
      brand,
      features: features ? (Array.isArray(features) ? features : [features]) : [],
      colors: colors ? (Array.isArray(colors) ? colors : [colors]) : [],
      isFeatured: req.body.isFeatured === 'true' || req.body.isFeatured === true,
      isFlashSale: req.body.isFlashSale === 'true' || req.body.isFlashSale === true,
      isNewArrival: req.body.isNewArrival === 'true' || req.body.isNewArrival === true,
      images,
    });

    if (product.reviewsList.length > 0) {
      recalculateProductRating(product);
      await product.save();
    }

    await product.populate('category', 'name slug icon');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Update product
// @route   PUT /api/admin/products/:id
// @access  Private/Admin
export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const {
      name,
      description,
      price,
      oldPrice,
      discount,
      category,
      stock,
      rating,
      reviews,
      brand,
      features,
      colors,
      isActive,
    } = req.body;

    // Update fields
    if (name) product.name = name;
    if (description) product.description = description;
    if (price !== undefined) product.price = parseFloat(price);
    if (oldPrice !== undefined) product.oldPrice = oldPrice ? parseFloat(oldPrice) : undefined;
    if (req.body.costPrice !== undefined) product.costPrice = parseFloat(req.body.costPrice) || 0;
    if (req.body.productType !== undefined) product.productType = req.body.productType === 'digital' ? 'digital' : 'physical';
    if (req.body.digitalFileUrl !== undefined) product.digitalFileUrl = req.body.digitalFileUrl;
    if (req.body.digitalFileName !== undefined) product.digitalFileName = req.body.digitalFileName;
    if (req.body.digitalInstructions !== undefined) product.digitalInstructions = req.body.digitalInstructions;
    if (discount !== undefined) product.discount = parseFloat(discount);
    if (category) {
      const categoryDoc = await Category.findById(category);
      if (!categoryDoc) {
        return res.status(404).json({ message: 'Category not found' });
      }
      product.category = category;
    }
    if (stock !== undefined) product.stock = parseInt(stock);
    if (rating !== undefined) product.rating = parseFloat(rating);
    if (reviews !== undefined) product.reviews = parseInt(reviews);
    if (brand !== undefined) product.brand = brand;
    if (features !== undefined) {
      product.features = Array.isArray(features) ? features : [features];
    }
    if (colors !== undefined) {
      product.colors = Array.isArray(colors) ? colors : [colors];
    }
    if (isActive !== undefined) product.isActive = isActive === 'true' || isActive === true;
    if (req.body.isFeatured !== undefined) product.isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
    if (req.body.isFlashSale !== undefined) product.isFlashSale = req.body.isFlashSale === 'true' || req.body.isFlashSale === true;
    if (req.body.isNewArrival !== undefined) product.isNewArrival = req.body.isNewArrival === 'true' || req.body.isNewArrival === true;

    // Handle new images (uploaded files and/or Firebase Storage URLs)
    if (req.body.imageUrls !== undefined) {
      let bodyImages = [];
      if (Array.isArray(req.body.imageUrls)) {
        bodyImages = req.body.imageUrls;
      } else if (typeof req.body.imageUrls === 'string') {
        try {
          const parsed = JSON.parse(req.body.imageUrls);
          bodyImages = Array.isArray(parsed) ? parsed : [req.body.imageUrls];
        } catch {
          bodyImages = req.body.imageUrls.split(',').map((s) => s.trim()).filter(Boolean);
        }
      }
      product.images = bodyImages;
    }
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map((file) => `/uploads/${file.filename}`);
      product.images = [...product.images, ...newImages];
    }

    await product.save();
    await product.populate('category', 'name slug icon');

    res.json({
      success: true,
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Delete product
// @route   DELETE /api/admin/products/:id
// @access  Private/Admin
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await product.deleteOne();

    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Delete a customer review from a product (Admin moderation)
// @route   DELETE /api/admin/products/:productId/reviews/:reviewId
// @access  Private/Admin
export const deleteProductReview = async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    product.reviewsList = (product.reviewsList || []).filter(
      (r) => r._id.toString() !== req.params.reviewId
    );
    const count = product.reviewsList.length;
    const avgRating =
      count > 0
        ? product.reviewsList.reduce((acc, r) => acc + r.rating, 0) / count
        : 0;
    product.reviews = count;
    product.rating = Number(avgRating.toFixed(1));
    await product.save();

    res.json({
      success: true,
      message: 'Review deleted',
      product,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Admin adds N authentic humanistic reviews or a custom review to a product
// @route   POST /api/admin/products/:id/reviews/generate
// @access  Private/Admin
export const adminAddProductReviews = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const { count, reviewerName, rating, comment } = req.body;

    if (comment && comment.trim()) {
      product.reviewsList.push({
        userName: (reviewerName || 'Verified Buyer').trim(),
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        comment: comment.trim(),
        verifiedPurchase: true,
        createdAt: new Date(),
      });
    } else {
      const qty = Math.min(50, Math.max(1, parseInt(count) || 1));
      const newReviews = buildHumanisticReviews(product.name, product.productType, qty);
      product.reviewsList.push(...newReviews);
    }

    recalculateProductRating(product);
    await product.save();

    res.status(201).json({
      success: true,
      message: `Added authentic review(s). Total reviews: ${product.reviews}`,
      product,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Create category
// @route   POST /api/admin/categories
// @access  Private/Admin
export const createCategory = async (req, res) => {
  try {
    const { name, icon, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const category = await Category.create({
      name,
      icon: icon || '📦',
      description,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Category already exists' });
    }
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Update category
// @route   PUT /api/admin/categories/:id
// @access  Private/Admin
export const updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const { name, icon, description } = req.body;

    if (name) category.name = name;
    if (icon) category.icon = icon;
    if (description !== undefined) category.description = description;

    await category.save();

    res.json({
      success: true,
      message: 'Category updated successfully',
      category,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Delete category
// @route   DELETE /api/admin/categories/:id
// @access  Private/Admin
export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    // Check if any products use this category
    const productsCount = await Product.countDocuments({ category: category._id });
    if (productsCount > 0 && req.query.force !== 'true') {
      return res.status(400).json({
        message: `Cannot delete category. ${productsCount} product(s) are using it.`,
        productsCount,
      });
    }

    if (productsCount > 0 && req.query.force === 'true') {
      await Product.updateMany({ category: category._id }, { $unset: { category: '' } });
    }

    await category.deleteOne();

    res.json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Get all orders with search, filter, sort, and pagination (thousands-ready)
// @route   GET /api/admin/orders
// @access  Private/Admin
export const getAllOrders = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 25));
    const skip = (page - 1) * limit;
    const search = (req.query.search || '').trim();
    const status = (req.query.status || '').trim();
    const isPaid = req.query.isPaid;
    const paymentMethod = (req.query.paymentMethod || '').trim();
    const deliveryFilter = (req.query.deliveryFilter || '').trim();
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    const query = {};
    if (status) query.status = status;
    if (paymentMethod) query.paymentMethod = paymentMethod;
    if (isPaid === 'true') query.isPaid = true;
    if (isPaid === 'false') query.isPaid = false;
    if (deliveryFilter === 'email_sent') query.deliveryEmailSentAt = { $ne: null };
    if (deliveryFilter === 'email_pending') query.deliveryEmailSentAt = { $eq: null };
    if (deliveryFilter === 'wa_sent') query.whatsappSentAt = { $ne: null };
    if (deliveryFilter === 'wa_pending') query.whatsappSentAt = { $eq: null };

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const matchingUsers = await User.find({
        $or: [{ name: regex }, { email: regex }, { phone: regex }],
      }).select('_id');
      const userIds = matchingUsers.map((u) => u._id);

      const orClauses = [
        { 'shippingAddress.fullName': regex },
        { 'shippingAddress.phone': regex },
        { 'shippingAddress.city': regex },
        { 'manualPayment.senderNumber': regex },
        { 'manualPayment.receiverNumber': regex },
        { 'manualPayment.transactionId': regex },
        { couponCode: regex },
        { 'items.name': regex },
        { user: { $in: userIds } },
      ];
      if (/^[a-f0-9]{24}$/i.test(search)) {
        orClauses.push({ _id: search });
      }
      query.$or = orClauses;
    }

    const allowedSort = ['createdAt', 'totalPrice', 'netProfit', 'status'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('user', 'name email phone')
        .populate('items.product', 'name images productType')
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(query),
    ]);

    // Attach latest EmailLog status per order so failed email deliveries are never hidden
    const orderIds = orders.map((o) => o._id);
    if (orderIds.length > 0) {
      const logs = await EmailLog.find({ orderId: { $in: orderIds } })
        .sort({ createdAt: -1 })
        .select('orderId status error createdAt')
        .lean();
      const latestByOrder = new Map();
      for (const lg of logs) {
        const key = String(lg.orderId);
        if (!latestByOrder.has(key)) latestByOrder.set(key, lg);
      }
      for (const o of orders) {
        const lg = latestByOrder.get(String(o._id));
        if (lg) {
          o.lastEmailStatus = lg.status;
          o.lastEmailError = lg.error || '';
          o.lastEmailAt = lg.createdAt;
        }
      }
    }

    res.json({
      success: true,
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Update order status
// @route   PUT /api/admin/orders/:id
// @access  Private/Admin
export const updateOrderStatus = async (req, res) => {
  try {
    const { status, isPaid } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (status) {
      const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }

      // Restore stock if transitioning to cancelled from a non-cancelled state
      if (status === 'cancelled' && order.status !== 'cancelled') {
        for (const item of order.items || []) {
          if (item.product) {
            await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
          }
        }
      }

      order.status = status;

      if (status === 'delivered') {
        order.isDelivered = true;
        order.deliveredAt = new Date();
        order.isPaid = true;
        if (!order.paidAt) order.paidAt = new Date();
      }
    }

    if (isPaid !== undefined) {
      order.isPaid = Boolean(isPaid);
      order.paidAt = order.isPaid ? order.paidAt || new Date() : undefined;
    }

    await order.save();
    await order.populate('user', 'name email');
    await order.populate('items.product', 'name images');

    let emailStatus = null;
    let emailError = '';
    if (order.isPaid || order.status === 'delivered') {
      try {
        const er = await sendOrderVerifiedEmail(order);
        emailStatus = er?.skipped ? 'skipped' : 'sent';
      } catch (e) {
        console.warn('Auto delivery email failed:', e.message);
        emailStatus = 'failed';
        emailError = e.message || 'Email send failed';
      }
    }

    res.json({
      success: true,
      message:
        emailStatus === 'failed'
          ? `Order updated, but email failed: ${emailError}`
          : 'Order updated successfully',
      emailStatus,
      emailError,
      order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Verify or reject manual bKash/Nagad transaction (Admin)
// @route   PUT /api/admin/orders/:id/verify-payment
// @access  Private/Admin
export const verifyManualPayment = async (req, res) => {
  try {
    const { action, note } = req.body; // action: 'verify' | 'reject'
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (!order.manualPayment) order.manualPayment = {};

    if (action === 'verify') {
      order.manualPayment.verificationStatus = 'verified';
      order.manualPayment.verifiedAt = new Date();
      order.manualPayment.verificationNote = note || 'Verified by Admin';
      order.isPaid = true;
      order.paidAt = order.paidAt || new Date();
      if (order.status === 'pending') {
        order.status = order.isDigitalOnly ? 'delivered' : 'processing';
        if (order.isDigitalOnly) {
          order.isDelivered = true;
          order.deliveredAt = new Date();
        }
      }
    } else if (action === 'reject') {
      order.manualPayment.verificationStatus = 'rejected';
      order.manualPayment.verificationNote = note || 'Transaction could not be verified';
      order.isPaid = false;
    } else {
      return res.status(400).json({ message: 'Invalid verification action' });
    }

    await order.save();
    await order.populate('user', 'name email');

    let emailStatus = null;
    let emailError = '';
    if (action === 'verify') {
      try {
        const er = await sendOrderVerifiedEmail(order);
        emailStatus = er?.skipped ? 'skipped' : 'sent';
      } catch (e) {
        console.warn('Auto verify delivery email failed:', e.message);
        emailStatus = 'failed';
        emailError = e.message || 'Email send failed';
      }
    }

    res.json({
      success: true,
      message:
        action === 'verify'
          ? emailStatus === 'sent'
            ? 'Payment verified & PDF delivery email sent!'
            : emailStatus === 'failed'
            ? `Payment verified, but email failed: ${emailError}`
            : 'Payment verified & order marked paid!'
          : 'Payment marked as rejected',
      emailStatus,
      emailError,
      order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Verification failed' });
  }
};

// @desc    Mark or unmark Email / WhatsApp delivery channel for an order (Admin)
// @route   PUT /api/admin/orders/:id/mark-delivery
// @access  Private/Admin
export const markOrderDeliveryChannel = async (req, res) => {
  try {
    const { channel, sent = true } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (channel === 'whatsapp') {
      order.whatsappSentAt = sent ? new Date() : null;
    } else if (channel === 'email') {
      order.deliveryEmailSentAt = sent ? new Date() : null;
    } else {
      return res.status(400).json({ message: 'Invalid delivery channel' });
    }
    await order.save();
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update delivery tracking' });
  }
};

// @desc    Get order by ID (detailed inspection for Admin)
// @route   GET /api/admin/orders/:id
// @access  Private/Admin
export const getOrderDetails = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email createdAt')
      .populate('items.product', 'name images price');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Delete order (Admin)
// @route   DELETE /api/admin/orders/:id
// @access  Private/Admin
export const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    await order.deleteOne();

    res.json({
      success: true,
      message: 'Order deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Get all users with search, filter, sort, and pagination (thousands-ready)
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 25));
    const skip = (page - 1) * limit;
    const search = (req.query.search || '').trim();
    const role = (req.query.role || '').trim();
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    const query = {};
    if (role) query.role = role;
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { address: regex },
        { 'savedCheckout.phone': regex },
        { 'savedCheckout.city': regex },
        { 'savedCheckout.address': regex },
        { customerTags: regex },
      ];
    }

    const allowedSort = ['createdAt', 'name', 'email', 'totalSpentAmount', 'totalOrdersCount', 'lastLoginAt'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';

    const [users, totalUsers] = await Promise.all([
      User.find(query)
        .select('-password +lastIssuedPassword')
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
    ]);

    res.json({
      success: true,
      users,
      totalUsers,
      pagination: {
        page,
        limit,
        total: totalUsers,
        pages: Math.max(1, Math.ceil(totalUsers / limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Get full 360-degree Customer Profile (identity, saved info, purchase history, cart, wishlist, funnel, messages)
// @route   GET /api/admin/users/:id/profile
// @access  Private/Admin
export const getCustomerProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password +lastIssuedPassword');
    if (!user) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const [orders, cart, wishlist, funnelEvents, messages] = await Promise.all([
      Order.find({ user: user._id }).sort({ createdAt: -1 }).lean(),
      Cart.findOne({ user: user._id }).populate('items.product', 'name price images productType').lean(),
      Wishlist.findOne({ user: user._id }).populate('products', 'name price images').lean(),
      FunnelEvent.find({
        $or: [{ user: user._id }, { customerEmail: user.email }],
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      ContactMessage.find({ email: user.email }).sort({ createdAt: -1 }).lean(),
    ]);

    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalSpent = activeOrders.reduce((s, o) => s + (o.totalPrice || 0), 0);
    const totalProfitGenerated = activeOrders.reduce((s, o) => s + (o.netProfit || 0), 0);
    const paidOrders = activeOrders.filter((o) => o.isPaid).length;
    const digitalItemsBought = activeOrders.reduce(
      (s, o) => s + (o.items || []).filter((i) => i.productType === 'digital').length,
      0
    );

    res.json({
      success: true,
      profile: {
        user,
        stats: {
          totalOrders: orders.length,
          paidOrders,
          cancelledOrders: orders.length - activeOrders.length,
          totalSpent,
          totalProfitGenerated,
          avgOrderValue: activeOrders.length ? totalSpent / activeOrders.length : 0,
          lastOrderDate: orders[0]?.createdAt || null,
          digitalItemsBought,
        },
        orders,
        cartItems: cart?.items || [],
        wishlistProducts: wishlist?.products || [],
        funnelEvents,
        messages,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to load customer profile' });
  }
};

// @desc    Update customer admin notes & tags
// @route   PUT /api/admin/users/:id/notes
// @access  Private/Admin
export const updateCustomerNotes = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    const { adminNotes, customerTags } = req.body;
    if (adminNotes !== undefined) user.adminNotes = adminNotes;
    if (customerTags !== undefined) {
      user.customerTags = Array.isArray(customerTags)
        ? customerTags
        : String(customerTags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }
    await user.save({ validateBeforeSave: false });
    res.json({ success: true, message: 'Customer notes saved', user });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update customer notes' });
  }
};

// @desc    Admin sets/resets a user's password so they can log in and admin can share it
// @route   PUT /api/admin/users/:id/password
// @access  Private/Admin
export const adminSetUserPassword = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await User.findById(req.params.id).select('+password +lastIssuedPassword');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.password = password;
    user.lastIssuedPassword = password;
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: `Password updated for ${user.email}`,
      lastIssuedPassword: password,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Create a new Admin account directly from Admin Panel
// @route   POST /api/admin/users/create-admin
// @access  Private/Admin
export const createAdminUser = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !name.trim() || !email || !email.trim()) {
      return res.status(400).json({ message: 'Name and email are required' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({
        message: 'An account with this email already exists. Use "Make Admin" on the user row instead.',
      });
    }

    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      lastIssuedPassword: password,
      phone: (phone || '').trim(),
      role: 'admin',
    });

    res.status(201).json({
      success: true,
      message: `New Admin (${created.email}) created successfully`,
      user: {
        _id: created._id,
        name: created.name,
        email: created.email,
        phone: created.phone,
        role: created.role,
        lastIssuedPassword: password,
        createdAt: created.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Full Profit & Store Analytics Overview
// @route   GET /api/admin/analytics
// @access  Private/Admin
export const getAnalyticsOverview = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    const products = await Product.find().lean();

    const productCostMap = {};
    products.forEach((p) => {
      productCostMap[p._id.toString()] = {
        costPrice: p.costPrice || 0,
        productType: p.productType || 'physical',
      };
    });

    let totalRevenue = 0;
    let totalCost = 0;
    let paidRevenue = 0;
    let paidCost = 0;
    let digitalOrdersCount = 0;
    let physicalOrdersCount = 0;

    const dailyMap = {};
    const productStatsMap = {};
    const paymentMap = {};
    const statusMap = {};

    for (const order of orders) {
      if (order.status === 'cancelled') continue;

      const orderRevenue = order.itemsPrice || order.totalPrice || 0;
      let orderCost = order.costTotal || 0;
      if (!orderCost && order.items?.length) {
        orderCost = order.items.reduce((sum, item) => {
          const fallbackCost = productCostMap[item.product?.toString()]?.costPrice || 0;
          return sum + (item.costPrice || fallbackCost) * (item.quantity || 1);
        }, 0);
      }

      totalRevenue += orderRevenue;
      totalCost += orderCost;

      if (order.isPaid || order.status === 'delivered') {
        paidRevenue += orderRevenue;
        paidCost += orderCost;
      }

      if (order.isDigitalOnly || order.hasDigitalItems) {
        digitalOrdersCount += 1;
      } else {
        physicalOrdersCount += 1;
      }

      const dayKey = new Date(order.createdAt).toISOString().slice(0, 10);
      if (!dailyMap[dayKey]) {
        dailyMap[dayKey] = { date: dayKey, revenue: 0, cost: 0, profit: 0, orders: 0 };
      }
      dailyMap[dayKey].revenue += orderRevenue;
      dailyMap[dayKey].cost += orderCost;
      dailyMap[dayKey].profit += orderRevenue - orderCost;
      dailyMap[dayKey].orders += 1;

      const pm = order.paymentMethod || 'cash';
      if (!paymentMap[pm]) paymentMap[pm] = { method: pm, count: 0, revenue: 0 };
      paymentMap[pm].count += 1;
      paymentMap[pm].revenue += order.totalPrice || orderRevenue;

      const st = order.status || 'pending';
      statusMap[st] = (statusMap[st] || 0) + 1;

      for (const item of order.items || []) {
        const key = item.product?.toString() || item.name;
        const unitCost = item.costPrice || productCostMap[key]?.costPrice || 0;
        const itemRev = (item.price || 0) * (item.quantity || 1);
        const itemCst = unitCost * (item.quantity || 1);
        if (!productStatsMap[key]) {
          productStatsMap[key] = {
            name: item.name,
            productType: item.productType || productCostMap[key]?.productType || 'physical',
            unitsSold: 0,
            revenue: 0,
            cost: 0,
            profit: 0,
          };
        }
        productStatsMap[key].unitsSold += item.quantity || 1;
        productStatsMap[key].revenue += itemRev;
        productStatsMap[key].cost += itemCst;
        productStatsMap[key].profit += itemRev - itemCst;
      }
    }

    const totalNetProfit = totalRevenue - totalCost;
    const profitMarginPct = totalRevenue > 0 ? Math.round((totalNetProfit / totalRevenue) * 1000) / 10 : 0;
    const activeOrdersCount = orders.filter((o) => o.status !== 'cancelled').length;

    res.json({
      success: true,
      analytics: {
        profitSummary: {
          totalRevenue,
          totalCost,
          totalNetProfit,
          profitMarginPct,
          paidRevenue,
          paidNetProfit: paidRevenue - paidCost,
          totalOrders: activeOrdersCount,
          avgOrderValue: activeOrdersCount > 0 ? totalRevenue / activeOrdersCount : 0,
          digitalOrdersCount,
          physicalOrdersCount,
        },
        dailyTrend: Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date)).slice(-14),
        topProducts: Object.values(productStatsMap).sort((a, b) => b.profit - a.profit).slice(0, 10),
        paymentBreakdown: Object.values(paymentMap),
        statusBreakdown: statusMap,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Update user role (Admin)
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be user or admin' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Safety: Prevent self-demotion if admin is modifying own role
    if (user._id.toString() === req.user._id.toString() && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove your own admin privileges' });
    }

    user.role = role;
    await user.save();

    res.json({
      success: true,
      message: `User role updated to ${role}`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Delete user (Admin)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Safety: Prevent self-deletion
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};


