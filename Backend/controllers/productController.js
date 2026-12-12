import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import SiteSetting from '../models/SiteSetting.js';

// @desc    Get all products with pagination, partial search, and filters
// @route   GET /api/products
// @access  Public
export const getProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;
    const search = (req.query.search || '').trim();
    const category = (req.query.category || '').trim();
    const minPrice = req.query.minPrice;
    const maxPrice = req.query.maxPrice;
    const inStock = req.query.inStock === 'true';
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    const query = { isActive: true };

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ name: regex }, { description: regex }, { brand: regex }];
    }

    if (category) {
      const categoryDoc = await Category.findOne({ slug: category });
      if (!categoryDoc) {
        return res.json({
          success: true,
          products: [],
          pagination: { page, limit, total: 0, pages: 0 },
        });
      }
      query.category = categoryDoc._id;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    if (inStock) {
      query.stock = { $gt: 0 };
    }

    const products = await Product.find(query)
      .populate('category', 'name slug icon')
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limit);

    const total = await Product.countDocuments(query);

    res.json({
      success: true,
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name slug icon');

    if (!product || !product.isActive) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({
      success: true,
      product,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Get products by category
// @route   GET /api/products/category/:categorySlug
// @access  Public
export const getProductsByCategory = async (req, res) => {
  try {
    const category = await Category.findOne({ slug: req.params.categorySlug });
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const products = await Product.find({ category: category._id, isActive: true }).populate(
      'category',
      'name slug icon'
    );

    res.json({
      success: true,
      products,
      category,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Search products
// @route   GET /api/products/search?q=query
// @access  Public
export const searchProducts = async (req, res) => {
  try {
    const queryStr = (req.query.q || '').trim();
    const limit = parseInt(req.query.limit) || 20;

    if (!queryStr) {
      return res.json({ success: true, products: [] });
    }

    const escaped = queryStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');

    const products = await Product.find({
      isActive: true,
      $or: [{ name: regex }, { description: regex }, { brand: regex }],
    })
      .populate('category', 'name slug icon')
      .limit(limit);

    res.json({
      success: true,
      products,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Add a customer review to a product
// @route   POST /api/products/:id/reviews
// @access  Private
export const addProductReview = async (req, res) => {
  try {
    const siteSettings = await SiteSetting.findOne();
    if (siteSettings && siteSettings.enableReviews === false) {
      return res.status(403).json({ message: 'Customer reviews are currently disabled by Admin' });
    }

    const { rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!numericRating || numericRating < 1 || numericRating > 5 || !comment?.trim()) {
      return res.status(400).json({ message: 'Rating (1-5) and comment are required' });
    }

    const product = await Product.findById(req.params.id);
    if (!product || !product.isActive) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const hasPurchased = await Order.exists({
      user: req.user._id,
      'items.product': product._id,
      $or: [{ isPaid: true }, { status: 'delivered' }],
    });

    const alreadyReviewed = product.reviewsList.find(
      (r) => r.user?.toString() === req.user._id.toString()
    );
    if (alreadyReviewed) {
      alreadyReviewed.rating = numericRating;
      alreadyReviewed.comment = comment.trim();
      alreadyReviewed.verifiedPurchase = Boolean(hasPurchased);
      alreadyReviewed.createdAt = new Date();
    } else {
      product.reviewsList.push({
        user: req.user._id,
        userName: req.user.name || 'Customer',
        rating: numericRating,
        comment: comment.trim(),
        verifiedPurchase: Boolean(hasPurchased),
      });
    }

    const count = product.reviewsList.length;
    const avg =
      product.reviewsList.reduce((sum, r) => sum + r.rating, 0) / (count || 1);
    product.reviews = count;
    product.rating = Math.round(avg * 10) / 10;

    await product.save();

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully!',
      product,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to submit review' });
  }
};
