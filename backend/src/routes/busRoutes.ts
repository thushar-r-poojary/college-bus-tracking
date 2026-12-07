import express from 'express';
import { getBuses, getBusById, createBus, updateBus, deleteBus } from '../controllers/busController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, getBuses)
  .post(protect, authorizeRoles('admin'), createBus);

router.route('/:id')
  .get(protect, getBusById)
  .put(protect, authorizeRoles('admin'), updateBus)
  .delete(protect, authorizeRoles('admin'), deleteBus);

export default router;
