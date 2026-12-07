import mongoose, { Schema, Document } from 'mongoose';

export interface IBus extends Document {
  busNumber: string;
  registrationNumber: string;
  capacity: number;
  driverId?: mongoose.Types.ObjectId;
  routeId?: mongoose.Types.ObjectId;
  status: 'ACTIVE' | 'MAINTENANCE' | 'OUT_OF_SERVICE';
  currentLocation?: {
    latitude: number;
    longitude: number;
    speed: number;
    heading: number;
    timestamp: Date;
  };
  lastUpdated?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const BusSchema: Schema = new Schema(
  {
    busNumber: { type: String, required: true, unique: true },
    registrationNumber: { type: String, required: true, unique: true },
    capacity: { type: Number, required: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'Driver' },
    routeId: { type: Schema.Types.ObjectId, ref: 'Route' },
    status: { type: String, enum: ['ACTIVE', 'MAINTENANCE', 'OUT_OF_SERVICE'], default: 'ACTIVE' },
    currentLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      speed: { type: Number },
      heading: { type: Number },
      timestamp: { type: Date },
    },
    lastUpdated: { type: Date },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IBus>('Bus', BusSchema);
