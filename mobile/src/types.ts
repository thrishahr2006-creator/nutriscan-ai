export interface Medication {
  _id: string;
  drugName: string;
  dosageNotes: string;
  isActive: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  allergens: string[];
  conditions: string[];
  activeMedications: Medication[];
  createdAt?: string;
}

export interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DetectedIngredient {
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
  bbox: BBox;
  flagSeverity?: "none" | "review" | "moderate" | "high";
}

export interface AllergenAlert {
  allergen: string;
  ingredient: string;
  severity: "high";
  message: string;
}

export interface MedicationAlert {
  drugName: string;
  ingredient: string;
  severity: "low" | "moderate" | "high";
  warning: string;
  sourceReference: string;
}

export interface RecipeChanges {
  hasPreviousScan: boolean;
  added: string[];
  removed: string[];
  reordered: boolean;
}

export interface ScanRecord {
  _id: string;
  productName: string;
  language: string;
  rawOcrText: string;
  translatedText?: string;
  imageDataUrl?: string;
  detectedIngredients: DetectedIngredient[];
  allergenAlerts: AllergenAlert[];
  medicationAlerts: MedicationAlert[];
  recipeChanges: RecipeChanges;
  overallRisk: "low" | "moderate" | "high";
  maxNovaLevel: number;
  disclaimer: string;
  createdAt: string;
}

export interface AdminStats {
  users: number;
  scans: number;
  ingredients: number;
  interactions: number;
}

export interface IngredientItem {
  _id?: string;
  canonicalName: string;
  aliases: string[];
  insCode?: string | null;
  category: string;
  novaLevel: number;
  riskLevel: "low" | "moderate" | "high" | "unknown";
  allergenTags: string[];
}

export interface InteractionRule {
  _id?: string;
  drugName: string;
  ingredientOrTag: string;
  severity: "low" | "moderate" | "high";
  warning: string;
  sourceReference: string;
}

export type TabKey = "home" | "scan" | "health" | "account" | "admin";
