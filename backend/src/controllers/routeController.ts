import { Request, Response } from 'express';
import Route from '../models/Route.js';

export const getRoutes = async (req: Request, res: Response) => {
  try {
    const routes = await Route.find().populate('stops');
    res.json(routes);
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getRouteById = async (req: Request, res: Response) => {
  try {
    const route = await Route.findById(req.params.id).populate('stops');
    if (route) res.json(route);
    else res.status(404).json({ message: 'Route not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createRoute = async (req: Request, res: Response) => {
  try {
    const route = new Route(req.body);
    const createdRoute = await route.save();
    res.status(201).json(createdRoute);
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const updateRoute = async (req: Request, res: Response) => {
  try {
    const route = await Route.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (route) res.json(route);
    else res.status(404).json({ message: 'Route not found' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const deleteRoute = async (req: Request, res: Response) => {
  try {
    const route = await Route.findByIdAndDelete(req.params.id);
    if (route) res.json({ message: 'Route removed' });
    else res.status(404).json({ message: 'Route not found' });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
};
