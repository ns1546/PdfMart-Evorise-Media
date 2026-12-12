import express from 'express';
import {
  trackFunnelEvent,
  getAdminFunnel,
  updateFunnelStatus,
  deleteFunnelRecord,
} from '../controllers/analyticsController.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

router.post('/track', trackFunnelEvent);
router.get('/admin/funnel', protect, admin, getAdminFunnel);
router.put('/admin/funnel/:id', protect, admin, updateFunnelStatus);
router.delete('/admin/funnel/:id', protect, admin, deleteFunnelRecord);

export default router;
