import express from 'express';
import { getTrips, getTripById, startTrip, pauseTrip, resumeTrip, endTrip } from '../controllers/tripController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getTrips);
router.get('/:id', protect, getTripById);

router.post('/:id/start', protect, authorizeRoles('admin', 'driver'), startTrip);
router.post('/:id/pause', protect, authorizeRoles('admin', 'driver'), pauseTrip);
router.post('/:id/resume', protect, authorizeRoles('admin', 'driver'), resumeTrip);
router.post('/:id/end', protect, authorizeRoles('admin', 'driver'), endTrip);

export default router;
