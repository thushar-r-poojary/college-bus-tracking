import mongoose, { Schema, Document } from 'mongoose';

export interface ITrip extends Document {
  busId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  routeId: mongoose.Types.ObjectId;
  startTime?: Date;
  endTime?: Date;
  status: 'NOT_STARTED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';
  distanceTravelled?: number;
  createdAt: Date;
  updatedAt: Date;
}

const TripSchema: Schema = new Schema(
  {
    busId: { type: Schema.Types.ObjectId, ref: 'Bus', required: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'Driver', required: true },
    routeId: { type: Schema.Types.ObjectId, ref: 'Route', required: true },
    startTime: { type: Date },
    endTime: { type: Date },
    status: {
      type: String,
      enum: ['NOT_STARTED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED'],
      default: 'NOT_STARTED',
    },
    distanceTravelled: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<ITrip>('Trip', TripSchema);
