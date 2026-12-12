import express from 'express';
import {
  getPublishedPages,
  getPageBySlug,
  getAllPagesAdmin,
  createPage,
  updatePage,
  deletePage,
} from '../controllers/pageController.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

router.get('/admin/all', protect, admin, getAllPagesAdmin);
router.post('/admin', protect, admin, createPage);
router.put('/admin/:id', protect, admin, updatePage);
router.delete('/admin/:id', protect, admin, deletePage);

router.get('/', getPublishedPages);
router.get('/:slug', getPageBySlug);

export default router;
