import express from 'express';
import { getPublicSettings, getAdminSettings, updateSettings } from '../controllers/settingsController.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

// Public route to fetch store settings and public marketing IDs
router.get('/', getPublicSettings);

// Admin routes
router.get('/admin', protect, admin, getAdminSettings);
router.put('/admin', protect, admin, updateSettings);

export default router;

