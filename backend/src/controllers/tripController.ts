import { Request, Response } from 'express';
import Trip from '../models/Trip.js';

export const getTrips = async (req: Request, res: Response) => {
  try {
    const trips = await Trip.find().populate('busId driverId routeId');
    res.json(trips);
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getTripById = async (req: Request, res: Response) => {
  try {
    const trip = await Trip.findById(req.params.id).populate('busId driverId routeId');
    if (trip) res.json(trip);
    else res.status(404).json({ message: 'Trip not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const startTrip = async (req: Request, res: Response) => {
  try {
    const trip = await Trip.findByIdAndUpdate(req.params.id, { status: 'ACTIVE', startTime: new Date() }, { new: true });
    if (trip) res.json(trip);
    else res.status(404).json({ message: 'Trip not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const pauseTrip = async (req: Request, res: Response) => {
  try {
    const trip = await Trip.findByIdAndUpdate(req.params.id, { status: 'PAUSED' }, { new: true });
    if (trip) res.json(trip);
    else res.status(404).json({ message: 'Trip not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const resumeTrip = async (req: Request, res: Response) => {
  try {
    const trip = await Trip.findByIdAndUpdate(req.params.id, { status: 'ACTIVE' }, { new: true });
    if (trip) res.json(trip);
    else res.status(404).json({ message: 'Trip not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const endTrip = async (req: Request, res: Response) => {
  try {
    const trip = await Trip.findByIdAndUpdate(req.params.id, { status: 'COMPLETED', endTime: new Date() }, { new: true });
    if (trip) res.json(trip);
    else res.status(404).json({ message: 'Trip not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};
