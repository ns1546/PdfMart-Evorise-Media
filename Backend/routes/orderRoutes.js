import express from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  initAutomatedPayment,
  paymentCallback,
} from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/payment-callback/:orderId', paymentCallback);

router.use(protect);

router.post('/', createOrder);
router.post('/:id/automated-pay', initAutomatedPayment);
router.get('/', getMyOrders);
router.get('/:id', getOrderById);

export default router;
