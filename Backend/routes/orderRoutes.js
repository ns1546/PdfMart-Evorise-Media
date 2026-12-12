import express from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  lookupGuestOrders,
  claimGuestOrders,
  initAutomatedPayment,
  paymentCallback,
} from '../controllers/orderController.js';
import { protect, optionalProtect } from '../middleware/auth.js';

const router = express.Router();

router.post('/payment-callback/:orderId', paymentCallback);
router.post('/guest-lookup', lookupGuestOrders);

router.post('/', optionalProtect, createOrder);
router.post('/claim-guest', protect, claimGuestOrders);
router.post('/:id/automated-pay', optionalProtect, initAutomatedPayment);
router.get('/', protect, getMyOrders);
router.get('/:id', optionalProtect, getOrderById);

export default router;
