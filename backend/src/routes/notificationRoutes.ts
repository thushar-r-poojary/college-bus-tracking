import express from 'express';
import { getNotifications, createNotification, markAsRead } from '../controllers/notificationController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, getNotifications)
  .post(protect, authorizeRoles('admin'), createNotification);

router.route('/:id/read')
  .put(protect, markAsRead);

export default router;
