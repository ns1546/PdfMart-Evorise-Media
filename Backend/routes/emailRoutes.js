import express from 'express';
import { protect, admin } from '../middleware/auth.js';
import {
  getEmailOverview,
  updateEmailSettings,
  previewEmailTemplate,
  sendTestEmail,
  sendOrderDeliveryEmailManual,
  sendEmailCampaign,
  addEmailContact,
  deleteEmailContact,
} from '../controllers/emailController.js';

const router = express.Router();

router.use(protect);
router.use(admin);

router.get('/overview', getEmailOverview);
router.put('/settings', updateEmailSettings);
router.post('/preview', previewEmailTemplate);
router.post('/test', sendTestEmail);
router.post('/send-order/:orderId', sendOrderDeliveryEmailManual);
router.post('/campaign', sendEmailCampaign);
router.post('/contacts', addEmailContact);
router.delete('/contacts/:email', deleteEmailContact);

export default router;
