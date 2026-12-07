import { Request, Response } from 'express';
import Notification from '../models/Notification.js';

export const getNotifications = async (req: Request, res: Response) => {
  try {
    const notifications = await Notification.find().sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createNotification = async (req: Request, res: Response) => {
  try {
    const notification = new Notification(req.body);
    const createdNotification = await notification.save();
    res.status(201).json(createdNotification);
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const markAsRead = async (req: Request, res: Response) => {
  try {
    const notification = await Notification.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
    if (notification) res.json(notification);
    else res.status(404).json({ message: 'Notification not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};
