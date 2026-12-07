import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Mock schema imports manually to bypass TS compilation issues in a quick script
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, required: true },
  role: { type: String, enum: ['admin', 'driver', 'student'], required: true },
}, { timestamps: true });

const driverSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  licenseNumber: { type: String, required: true },
});

const studentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  enrollmentNumber: { type: String, required: true },
  department: { type: String, required: true },
  assignedBusId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus' },
});

const User = mongoose.models.User || mongoose.model('User', userSchema);
const Driver = mongoose.models.Driver || mongoose.model('Driver', driverSchema);
const Student = mongoose.models.Student || mongoose.model('Student', studentSchema);

const seedDB = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/college-bus-tracking');
    console.log('MongoDB Connected');

    // Clear existing
    await User.deleteMany();
    await Driver.deleteMany();
    await Student.deleteMany();

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    // 1. Create Admin
    await User.create({
      name: 'Super Admin',
      email: 'admin@college.edu',
      password: hashedPassword,
      phone: '1234567890',
      role: 'admin'
    });

    // 2. Create Driver
    const driverUser = await User.create({
      name: 'John Driver',
      email: 'driver@college.edu',
      password: hashedPassword,
      phone: '0987654321',
      role: 'driver'
    });

    await Driver.create({
      userId: driverUser._id,
      licenseNumber: 'DL-KA-2026'
    });

    // 3. Create Student
    const studentUser = await User.create({
      name: 'Alice Student',
      email: 'student@college.edu',
      password: hashedPassword,
      phone: '5555555555',
      role: 'student'
    });

    await Student.create({
      userId: studentUser._id,
      enrollmentNumber: 'MCA-2026-001',
      department: 'MCA'
    });

    console.log('Database successfully seeded!');
    console.log('Credentials:');
    console.log('Admin: admin@college.edu / password123');
    console.log('Driver: driver@college.edu / password123');
    console.log('Student: student@college.edu / password123');

    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedDB();
