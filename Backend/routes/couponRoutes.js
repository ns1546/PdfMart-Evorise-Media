import express from 'express';
import {
  validateCoupon,
  getAllCoupons,
  createCoupon,
  deleteCoupon,
} from '../controllers/couponController.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

// Public / User route to validate discount code
router.post('/validate', validateCoupon);

// Admin routes to manage coupons
router.get('/admin', protect, admin, getAllCoupons);
router.post('/admin', protect, admin, createCoupon);
router.delete('/admin/:id', protect, admin, deleteCoupon);

export default router;

