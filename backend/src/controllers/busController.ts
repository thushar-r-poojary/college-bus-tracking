import { Request, Response } from 'express';
import Bus from '../models/Bus.js';

export const getBuses = async (req: Request, res: Response) => {
  try {
    const buses = await Bus.find().populate('driverId').populate('routeId');
    res.json(buses);
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getBusById = async (req: Request, res: Response) => {
  try {
    const bus = await Bus.findById(req.params.id).populate('driverId').populate('routeId');
    if (bus) res.json(bus);
    else res.status(404).json({ message: 'Bus not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createBus = async (req: Request, res: Response) => {
  try {
    const bus = new Bus(req.body);
    const createdBus = await bus.save();
    res.status(201).json(createdBus);
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const updateBus = async (req: Request, res: Response) => {
  try {
    const bus = await Bus.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (bus) res.json(bus);
    else res.status(404).json({ message: 'Bus not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const deleteBus = async (req: Request, res: Response) => {
  try {
    const bus = await Bus.findByIdAndDelete(req.params.id);
    if (bus) res.json({ message: 'Bus removed' });
    else res.status(404).json({ message: 'Bus not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};
