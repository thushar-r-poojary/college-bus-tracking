import mongoose, { Schema, Document } from 'mongoose';

export interface IStop extends Document {
  name: string;
  latitude: number;
  longitude: number;
  sequence: number;
  estimatedArrivalTime?: string; // e.g. "08:30 AM"
  createdAt: Date;
  updatedAt: Date;
}

const StopSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    sequence: { type: Number, required: true },
    estimatedArrivalTime: { type: String },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IStop>('Stop', StopSchema);
