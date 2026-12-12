import express from 'express';
import {
  getProducts,
  getProductById,
  getProductsByCategory,
  searchProducts,
  addProductReview,
} from '../controllers/productController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/search', searchProducts);
router.get('/category/:categorySlug', getProductsByCategory);
router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/:id/reviews', protect, addProductReview);

export default router;
