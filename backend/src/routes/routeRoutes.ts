import express from 'express';
import { getRoutes, getRouteById, createRoute, updateRoute, deleteRoute } from '../controllers/routeController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, getRoutes)
  .post(protect, authorizeRoles('admin'), createRoute);

router.route('/:id')
  .get(protect, getRouteById)
  .put(protect, authorizeRoles('admin'), updateRoute)
  .delete(protect, authorizeRoles('admin'), deleteRoute);

export default router;
