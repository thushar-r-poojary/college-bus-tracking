import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Driver from '../models/Driver.js';
import generateToken from '../utils/generateToken.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import mongoose from 'mongoose';

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, phone, role } = req.body;

    const userExists = await User.findOne({ email });

    if (userExists) {
      res.status(400).json({ message: 'User already exists' });
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role,
    });

    if (user) {
      // In a real scenario, you'd create a corresponding Student or Driver profile based on the role, 
      // or the admin creates them. For now, we just create the User.

      res.status(201).json({
        message: 'User registered successfully',
        token: generateToken(user._id as unknown as string),
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && user.password && (await bcrypt.compare(password, user.password))) {
      res.json({
        token: generateToken(user._id as unknown as string),
        user: {
          id: user._id,
          name: user.name,
          role: user.role,
        },
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

// @desc    Logout user / clear cookie or tokens from client side
// @route   POST /api/auth/logout
// @access  Public
export const logout = async (req: Request, res: Response): Promise<void> => {
  // Since we use JWT in authorization header, logout is handled on client by destroying token.
  // We provide this endpoint to fulfill the requirements.
  res.json({ message: 'Logged out successfully' });
};

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user?._id).select('-password');
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    let profileData: any = {};
    if (user.role === 'student') {
      const student = await Student.findOne({ userId: user._id }).populate('busId');
      if (student && student.busId) {
        profileData.assignedBusId = (student.busId as any).busNumber || (student.busId as any)._id;
      }
    } else if (user.role === 'driver') {
      const driver = await Driver.findOne({ userId: user._id });
      if (driver) {
        // Find which bus this driver is assigned to
        const bus = await mongoose.model('Bus').findOne({ driverId: driver._id });
        if (bus) profileData.assignedBusId = bus.busNumber;
      }
    }

    res.json({ ...user.toObject(), ...profileData });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};
