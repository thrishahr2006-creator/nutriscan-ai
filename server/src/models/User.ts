import mongoose, { Schema, Document } from "mongoose";

export interface IMedication {
  _id?: mongoose.Types.ObjectId;
  drugName: string;
  dosageNotes?: string;
  isActive: boolean;
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: "user" | "admin";
  healthProfile: {
    allergens: string[];
    conditions: string[];
  };
  activeMedications: IMedication[];
  createdAt: Date;
  updatedAt: Date;
}

const MedicationSchema = new Schema<IMedication>(
  {
    drugName: { type: String, required: true, trim: true },
    dosageNotes: { type: String, default: "", trim: true },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    healthProfile: {
      allergens: { type: [String], default: [] },
      conditions: { type: [String], default: [] },
    },
    activeMedications: { type: [MedicationSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model<IUser>("User", UserSchema);
