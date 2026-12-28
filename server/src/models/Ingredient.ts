import mongoose, { Schema, Document } from "mongoose";

export interface IIngredient extends Document {
  canonicalName: string;
  aliases: string[];
  insCode?: string | null;
  category: string;
  novaLevel: number;
  riskLevel: "low" | "moderate" | "high" | "unknown";
  allergenTags: string[];
  description?: string;
}

const IngredientSchema = new Schema<IIngredient>(
  {
    canonicalName: { type: String, required: true, unique: true, trim: true },
    aliases: { type: [String], default: [] },
    insCode: { type: String, default: null, trim: true },
    category: { type: String, default: "Other", trim: true },
    novaLevel: { type: Number, min: 0, max: 4, default: 2 },
    riskLevel: { type: String, enum: ["low", "moderate", "high", "unknown"], default: "low" },
    allergenTags: { type: [String], default: [] },
    description: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model<IIngredient>("Ingredient", IngredientSchema);
