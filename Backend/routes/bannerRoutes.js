import express from 'express';
import {
  getPublicBanners,
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
} from '../controllers/bannerController.js';
import { protect, admin } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// Public route for storefront banners
router.get('/', getPublicBanners);

// Admin banner management
router.get('/admin', protect, admin, getAllBanners);
router.post('/admin', protect, admin, upload.single('image'), createBanner);
router.put('/admin/:id', protect, admin, upload.single('image'), updateBanner);
router.delete('/admin/:id', protect, admin, deleteBanner);

export default router;

