import express from 'express';
import {
  getDashboardStats,
  getAllProductsAdmin,
  createProduct,
  updateProduct,
  deleteProduct,
  deleteProductReview,
  adminAddProductReviews,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllOrders,
  getOrderDetails,
  updateOrderStatus,
  verifyManualPayment,
  markOrderDeliveryChannel,
  deleteOrder,
  getAllUsers,
  getCustomerProfile,
  updateCustomerNotes,
  updateUserRole,
  adminSetUserPassword,
  createAdminUser,
  deleteUser,
  getAnalyticsOverview,
} from '../controllers/adminController.js';
import { protect, admin } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// All routes require admin authentication
router.use(protect);
router.use(admin);

// Dashboard & Analytics
router.get('/dashboard', getDashboardStats);
router.get('/analytics', getAnalyticsOverview);

// Generic image upload fallback
router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file provided' });
  }
  res.json({
    success: true,
    url: `/uploads/${req.file.filename}`,
  });
});

// Products
router.get('/products', getAllProductsAdmin);
router.post('/products', upload.array('images', 5), createProduct);
router.put('/products/:id', upload.array('images', 5), updateProduct);
router.delete('/products/:id', deleteProduct);
router.post('/products/:id/reviews/generate', adminAddProductReviews);
router.delete('/products/:productId/reviews/:reviewId', deleteProductReview);

// Categories
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Orders
router.get('/orders', getAllOrders);
router.get('/orders/:id', getOrderDetails);
router.put('/orders/:id', updateOrderStatus);
router.put('/orders/:id/verify-payment', verifyManualPayment);
router.put('/orders/:id/mark-delivery', markOrderDeliveryChannel);
router.delete('/orders/:id', deleteOrder);

// Users Management & Full Customer 360 Profile
router.get('/users', getAllUsers);
router.post('/users/create-admin', createAdminUser);
router.get('/users/:id/profile', getCustomerProfile);
router.put('/users/:id/notes', updateCustomerNotes);
router.put('/users/:id/role', updateUserRole);
router.put('/users/:id/password', adminSetUserPassword);
router.delete('/users/:id', deleteUser);

export default router;

