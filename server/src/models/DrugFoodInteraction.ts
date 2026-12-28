import mongoose, { Schema, Document } from "mongoose";

export interface IDrugFoodInteraction extends Document {
  drugName: string;
  ingredientOrTag: string;
  severity: "low" | "moderate" | "high";
  warning: string;
  sourceReference: string;
}

const DrugFoodInteractionSchema = new Schema<IDrugFoodInteraction>(
  {
    drugName: { type: String, required: true, trim: true, lowercase: true },
    ingredientOrTag: { type: String, required: true, trim: true, lowercase: true },
    severity: { type: String, enum: ["low", "moderate", "high"], default: "moderate" },
    warning: { type: String, required: true, trim: true },
    sourceReference: { type: String, default: "OpenFDA Drug Labeling Reference" },
  },
  { timestamps: true }
);

export default mongoose.model<IDrugFoodInteraction>("DrugFoodInteraction", DrugFoodInteractionSchema);
