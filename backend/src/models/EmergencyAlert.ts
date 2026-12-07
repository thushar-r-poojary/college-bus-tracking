import mongoose, { Schema, Document } from 'mongoose';

export interface IEmergencyAlert extends Document {
  busId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  tripId: mongoose.Types.ObjectId;
  latitude: number;
  longitude: number;
  message?: string;
  status: 'ACTIVE' | 'RESOLVED';
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const EmergencyAlertSchema: Schema = new Schema(
  {
    busId: { type: Schema.Types.ObjectId, ref: 'Bus', required: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'Driver', required: true },
    tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    message: { type: String },
    status: { type: String, enum: ['ACTIVE', 'RESOLVED'], default: 'ACTIVE' },
    resolvedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IEmergencyAlert>('EmergencyAlert', EmergencyAlertSchema);
