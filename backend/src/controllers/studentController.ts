import { Request, Response } from 'express';
import Student from '../models/Student.js';
import User from '../models/User.js';

export const getStudents = async (req: Request, res: Response) => {
  try {
    const students = await Student.find().populate('userId', '-password').populate('routeId busId favoriteStopId');
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getStudentById = async (req: Request, res: Response) => {
  try {
    const student = await Student.findById(req.params.id).populate('userId', '-password').populate('routeId busId favoriteStopId');
    if (student) res.json(student);
    else res.status(404).json({ message: 'Student not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createStudent = async (req: Request, res: Response) => {
  try {
    const student = new Student(req.body);
    const createdStudent = await student.save();
    res.status(201).json(createdStudent);
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const updateStudent = async (req: Request, res: Response) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (student) res.json(student);
    else res.status(404).json({ message: 'Student not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const deleteStudent = async (req: Request, res: Response) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (student) res.json({ message: 'Student removed' });
    else res.status(404).json({ message: 'Student not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};
