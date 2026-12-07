import express from 'express';
import { getStops, createStop, updateStop, deleteStop } from '../controllers/stopController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, getStops)
  .post(protect, authorizeRoles('admin'), createStop);

router.route('/:id')
  .put(protect, authorizeRoles('admin'), updateStop)
  .delete(protect, authorizeRoles('admin'), deleteStop);

export default router;
