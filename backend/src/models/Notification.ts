import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  title: string;
  message: string;
  type: 'GENERAL' | 'BUS_STARTED' | 'BUS_APPROACHING' | 'BUS_ARRIVING' | 'BUS_DELAYED' | 'TRIP_COMPLETED' | 'EMERGENCY' | 'ROUTE_CHANGED';
  recipientId?: mongoose.Types.ObjectId;
  busId?: mongoose.Types.ObjectId;
  routeId?: mongoose.Types.ObjectId;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema: Schema = new Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['GENERAL', 'BUS_STARTED', 'BUS_APPROACHING', 'BUS_ARRIVING', 'BUS_DELAYED', 'TRIP_COMPLETED', 'EMERGENCY', 'ROUTE_CHANGED'],
      required: true,
    },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User' },
    busId: { type: Schema.Types.ObjectId, ref: 'Bus' },
    routeId: { type: Schema.Types.ObjectId, ref: 'Route' },
    isRead: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<INotification>('Notification', NotificationSchema);
