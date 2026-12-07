import express from 'express';
import { getEmergencies, createEmergency, resolveEmergency } from '../controllers/emergencyController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, authorizeRoles('admin'), getEmergencies)
  .post(protect, authorizeRoles('driver'), createEmergency);

router.route('/:id/resolve')
  .put(protect, authorizeRoles('admin'), resolveEmergency);

export default router;
