import mongoose, { Schema, Document } from 'mongoose';

export interface IDriver extends Document {
  userId: mongoose.Types.ObjectId;
  employeeId: string;
  licenseNumber: string;
  licenseExpiry: Date;
  assignedBusId?: mongoose.Types.ObjectId;
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE';
  createdAt: Date;
  updatedAt: Date;
}

const DriverSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, required: true, unique: true },
    licenseNumber: { type: String, required: true },
    licenseExpiry: { type: Date, required: true },
    assignedBusId: { type: Schema.Types.ObjectId, ref: 'Bus' },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE', 'ON_LEAVE'], default: 'ACTIVE' },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IDriver>('Driver', DriverSchema);
