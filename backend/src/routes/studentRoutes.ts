import express from 'express';
import { getStudents, getStudentById, createStudent, updateStudent, deleteStudent } from '../controllers/studentController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, authorizeRoles('admin'), getStudents)
  .post(protect, authorizeRoles('admin'), createStudent);

router.route('/:id')
  .get(protect, authorizeRoles('admin', 'student'), getStudentById)
  .put(protect, authorizeRoles('admin'), updateStudent)
  .delete(protect, authorizeRoles('admin'), deleteStudent);

export default router;
