import mongoose, { Schema, Document } from 'mongoose';

export interface ILocationHistory extends Document {
  busId: mongoose.Types.ObjectId;
  tripId: mongoose.Types.ObjectId;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  timestamp: Date;
}

const LocationHistorySchema: Schema = new Schema({
  busId: { type: Schema.Types.ObjectId, ref: 'Bus', required: true },
  tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  speed: { type: Number, default: 0 },
  heading: { type: Number, default: 0 },
  timestamp: { type: Date, required: true, default: Date.now },
});

export default mongoose.model<ILocationHistory>('LocationHistory', LocationHistorySchema);
