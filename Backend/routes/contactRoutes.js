import express from 'express';
import {
  submitContactMessage,
  getAllMessages,
  updateMessageStatus,
  deleteMessage,
  subscribeNewsletter,
  getSubscribers,
} from '../controllers/contactController.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.post('/', submitContactMessage);
router.post('/subscribe', subscribeNewsletter);

// Admin routes to review inquiries & subscribers
router.get('/admin', protect, admin, getAllMessages);
router.get('/admin/subscribers', protect, admin, getSubscribers);
router.put('/admin/:id', protect, admin, updateMessageStatus);
router.delete('/admin/:id', protect, admin, deleteMessage);

export default router;

