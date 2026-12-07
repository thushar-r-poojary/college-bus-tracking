import { Request, Response } from 'express';
import Stop from '../models/Stop.js';

export const getStops = async (req: Request, res: Response) => {
  try {
    const stops = await Stop.find().sort({ sequence: 1 });
    res.json(stops);
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createStop = async (req: Request, res: Response) => {
  try {
    const stop = new Stop(req.body);
    const createdStop = await stop.save();
    res.status(201).json(createdStop);
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const updateStop = async (req: Request, res: Response) => {
  try {
    const stop = await Stop.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (stop) res.json(stop);
    else res.status(404).json({ message: 'Stop not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const deleteStop = async (req: Request, res: Response) => {
  try {
    const stop = await Stop.findByIdAndDelete(req.params.id);
    if (stop) res.json({ message: 'Stop removed' });
    else res.status(404).json({ message: 'Stop not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};
