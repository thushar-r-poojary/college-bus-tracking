import mongoose, { Schema, Document } from 'mongoose';

export interface IRoute extends Document {
  name: string;
  description?: string;
  startPoint: string;
  endPoint: string;
  stops: mongoose.Types.ObjectId[];
  polyline?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

const RouteSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    startPoint: { type: String, required: true },
    endPoint: { type: String, required: true },
    stops: [{ type: Schema.Types.ObjectId, ref: 'Stop' }],
    polyline: { type: String },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IRoute>('Route', RouteSchema);
