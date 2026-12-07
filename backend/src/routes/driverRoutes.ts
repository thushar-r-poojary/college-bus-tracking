import express from 'express';
import { getDrivers, getDriverById, createDriver, updateDriver, deleteDriver } from '../controllers/driverController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, authorizeRoles('admin'), getDrivers)
  .post(protect, authorizeRoles('admin'), createDriver);

router.route('/:id')
  .get(protect, authorizeRoles('admin', 'driver'), getDriverById)
  .put(protect, authorizeRoles('admin'), updateDriver)
  .delete(protect, authorizeRoles('admin'), deleteDriver);

export default router;
