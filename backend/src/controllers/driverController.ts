import { Request, Response } from 'express';
import Driver from '../models/Driver.js';

export const getDrivers = async (req: Request, res: Response) => {
  try {
    const drivers = await Driver.find().populate('userId', '-password').populate('assignedBusId');
    res.json(drivers);
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getDriverById = async (req: Request, res: Response) => {
  try {
    const driver = await Driver.findById(req.params.id).populate('userId', '-password').populate('assignedBusId');
    if (driver) res.json(driver);
    else res.status(404).json({ message: 'Driver not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createDriver = async (req: Request, res: Response) => {
  try {
    const driver = new Driver(req.body);
    const createdDriver = await driver.save();
    res.status(201).json(createdDriver);
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const updateDriver = async (req: Request, res: Response) => {
  try {
    const driver = await Driver.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (driver) res.json(driver);
    else res.status(404).json({ message: 'Driver not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const deleteDriver = async (req: Request, res: Response) => {
  try {
    const driver = await Driver.findByIdAndDelete(req.params.id);
    if (driver) res.json({ message: 'Driver removed' });
    else res.status(404).json({ message: 'Driver not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};
