import mongoose, { Schema, Document } from "mongoose";

export interface IBBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface IDetectedIngredient {
  rawText: string;
  canonicalName: string;
  insCode?: string | null;
  category: string;
  novaLevel: number;
  riskLevel: string;
  allergenTags: string[];
  matchConfidence: number;
  matchStatus: "matched" | "needs_review" | "unmatched";
  ocrConfidence: number;
  bbox: IBBox;
  flagSeverity?: "none" | "review" | "moderate" | "high";
}

export interface IAllergenAlert {
  allergen: string;
  ingredient: string;
  severity: "high";
  message: string;
}

export interface IMedicationAlert {
  drugName: string;
  ingredient: string;
  severity: "low" | "moderate" | "high";
  warning: string;
  sourceReference: string;
}

export interface IRecipeChanges {
  hasPreviousScan: boolean;
  added: string[];
  removed: string[];
  reordered: boolean;
}

export interface IScan extends Document {
  userId: mongoose.Types.ObjectId;
  productName: string;
  language: string;
  rawOcrText: string;
  translatedText?: string;
  imageDataUrl?: string;
  detectedIngredients: IDetectedIngredient[];
  allergenAlerts: IAllergenAlert[];
  medicationAlerts: IMedicationAlert[];
  recipeChanges: IRecipeChanges;
  overallRisk: "low" | "moderate" | "high";
  maxNovaLevel: number;
  disclaimer: string;
  createdAt: Date;
}

const ScanSchema = new Schema<IScan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    productName: { type: String, default: "Untitled Product", trim: true },
    language: { type: String, default: "en" },
    rawOcrText: { type: String, default: "" },
    translatedText: { type: String, default: "" },
    imageDataUrl: { type: String, default: "" },
    detectedIngredients: { type: [Schema.Types.Mixed], default: [] },
    allergenAlerts: { type: [Schema.Types.Mixed], default: [] },
    medicationAlerts: { type: [Schema.Types.Mixed], default: [] },
    recipeChanges: {
      hasPreviousScan: { type: Boolean, default: false },
      added: { type: [String], default: [] },
      removed: { type: [String], default: [] },
      reordered: { type: Boolean, default: false },
    },
    overallRisk: { type: String, enum: ["low", "moderate", "high"], default: "low" },
    maxNovaLevel: { type: Number, default: 1 },
    disclaimer: {
      type: String,
      default: "Informational only. This analysis is not medical advice, a diagnosis, or a food-safety guarantee. Always verify physical product labels and consult a healthcare professional.",
    },
  },
  { timestamps: true }
);

export default mongoose.model<IScan>("Scan", ScanSchema);
