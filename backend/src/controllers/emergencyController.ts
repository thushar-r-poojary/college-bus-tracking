import { Request, Response } from 'express';
import EmergencyAlert from '../models/EmergencyAlert.js';

export const getEmergencies = async (req: Request, res: Response) => {
  try {
    const alerts = await EmergencyAlert.find().populate('busId driverId tripId').sort({ createdAt: -1 });
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createEmergency = async (req: Request, res: Response) => {
  try {
    const alert = new EmergencyAlert(req.body);
    const createdAlert = await alert.save();
    res.status(201).json(createdAlert);
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const resolveEmergency = async (req: Request, res: Response) => {
  try {
    const alert = await EmergencyAlert.findByIdAndUpdate(req.params.id, { status: 'RESOLVED', resolvedAt: new Date() }, { new: true });
    if (alert) res.json(alert);
    else res.status(404).json({ message: 'Emergency not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};
