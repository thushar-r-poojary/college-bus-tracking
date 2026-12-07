import mongoose, { Schema, Document } from 'mongoose';

export interface IStudent extends Document {
  userId: mongoose.Types.ObjectId;
  studentId: string;
  department?: string;
  year?: string;
  routeId?: mongoose.Types.ObjectId;
  busId?: mongoose.Types.ObjectId;
  favoriteStopId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const StudentSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    studentId: { type: String, required: true, unique: true },
    department: { type: String },
    year: { type: String },
    routeId: { type: Schema.Types.ObjectId, ref: 'Route' },
    busId: { type: Schema.Types.ObjectId, ref: 'Bus' },
    favoriteStopId: { type: Schema.Types.ObjectId, ref: 'Stop' },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IStudent>('Student', StudentSchema);
