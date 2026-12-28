import mongoose, { Schema, Document } from "mongoose";

export interface IProduct extends Document {
  userId: mongoose.Types.ObjectId;
  normalizedName: string;
  displayName: string;
  latestIngredients: string[];
  scanCount: number;
  lastScannedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    normalizedName: { type: String, required: true, trim: true, lowercase: true },
    displayName: { type: String, required: true, trim: true },
    latestIngredients: { type: [String], default: [] },
    scanCount: { type: Number, default: 1 },
    lastScannedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ProductSchema.index({ userId: 1, normalizedName: 1 }, { unique: true });

export default mongoose.model<IProduct>("Product", ProductSchema);
