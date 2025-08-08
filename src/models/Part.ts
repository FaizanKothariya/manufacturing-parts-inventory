import mongoose, { Schema, Document } from "mongoose";

export enum PartType {
  RAW = "RAW",
  ASSEMBLED = "ASSEMBLED",
}

export interface ConstituentPart {
  partId: string;
  quantity: number;
}

export interface PartDocument extends Document {
  _id: string;
  name: string;
  type: PartType;
  parts: ConstituentPart[];
  quantityInStock: number;
}

const ConstituentPartSchema = new Schema<ConstituentPart>({
  partId: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
});

const PartSchema = new Schema<PartDocument>({
  _id: { type: String, required: true },
  name: { type: String, unique: true, required: true },
  type: { type: String, enum: Object.values(PartType), required: true },
  parts: { type: [ConstituentPartSchema], default: [] },
  quantityInStock: { type: Number, default: 0, min: 0 },
});

export default mongoose.model<PartDocument>("Part", PartSchema);
