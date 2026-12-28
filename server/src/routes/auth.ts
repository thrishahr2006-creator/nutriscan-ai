import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User, { IUser } from "../models/User";
import { AuthRequest, requireAuth, signToken } from "../middleware/auth";
import {
  validateAllergen,
  validateLogin,
  validateMedication,
  validateRegister,
} from "../utils/validators";

const router = Router();

function serializeUser(user: IUser) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    allergens: user.healthProfile?.allergens || [],
    conditions: user.healthProfile?.conditions || [],
    activeMedications: (user.activeMedications || []).map((m) => ({
      _id: String(m._id),
      drugName: m.drugName,
      dosageNotes: m.dosageNotes || "",
      isActive: m.isActive !== false,
    })),
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
router.post("/register", async (req, res: Response) => {
  try {
    const error = validateRegister(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }

    const email = req.body.email.trim().toLowerCase();
    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const user = await User.create({
      name: req.body.name.trim(),
      email,
      passwordHash,
      role: "user",
      healthProfile: { allergens: [], conditions: [] },
      activeMedications: [],
    });

    const token = signToken({ userId: String(user._id), email: user.email, role: user.role });
    res.status(201).json({ token, user: serializeUser(user) });
  } catch (err: any) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Could not create account. Please try again." });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res: Response) => {
  try {
    const error = validateLogin(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }

    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const ok = await bcrypt.compare(req.body.password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const token = signToken({ userId: String(user._id), email: user.email, role: user.role });
    res.json({ token, user: serializeUser(user) });
  } catch (err: any) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// POST /api/auth/logout
router.post("/logout", (_req, res: Response) => {
  res.json({ ok: true, message: "Logged out successfully." });
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    res.json({ user: serializeUser(user) });
  } catch {
    res.status(500).json({ error: "Failed to load user profile." });
  }
});

// ===================== ALLERGENS CRUD =====================

// GET /api/auth/allergens
router.get("/allergens", requireAuth, async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }
  res.json({ allergens: user.healthProfile?.allergens || [] });
});

// POST /api/auth/allergens
router.post("/allergens", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const error = validateAllergen(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const allergen = req.body.allergen.trim();
    const user = await User.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    if (!user.healthProfile) user.healthProfile = { allergens: [], conditions: [] };
    const exists = user.healthProfile.allergens.some(
      (a) => a.trim().toLowerCase() === allergen.toLowerCase()
    );
    if (exists) {
      res.status(409).json({ error: "That allergen is already in your list." });
      return;
    }

    user.healthProfile.allergens.push(allergen);
    user.markModified("healthProfile");
    await user.save();

    res.status(201).json({ allergens: user.healthProfile.allergens });
  } catch (err) {
    console.error("Add allergen error:", err);
    res.status(500).json({ error: "Failed to add allergen." });
  }
});

// PUT /api/auth/allergens/:index
router.put("/allergens/:index", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const error = validateAllergen(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }

    const index = Number(req.params.index);
    const updated = req.body.allergen.trim();
    const user = await User.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    const list = user.healthProfile?.allergens || [];
    if (!Number.isInteger(index) || index < 0 || index >= list.length) {
      res.status(404).json({ error: "Allergen item not found." });
      return;
    }

    const dup = list.some(
      (a, idx) => idx !== index && a.trim().toLowerCase() === updated.toLowerCase()
    );
    if (dup) {
      res.status(409).json({ error: "That allergen already exists in your list." });
      return;
    }

    list[index] = updated;
    user.healthProfile.allergens = list;
    user.markModified("healthProfile");
    await user.save();

    res.json({ allergens: user.healthProfile.allergens });
  } catch (err) {
    console.error("Edit allergen error:", err);
    res.status(500).json({ error: "Failed to update allergen." });
  }
});

// DELETE /api/auth/allergens/:index
router.delete("/allergens/:index", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rawParam = decodeURIComponent(req.params.index);
    const user = await User.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    const list = user.healthProfile?.allergens || [];
    const asNumber = Number(rawParam);

    let newList: string[];
    if (/^\d+$/.test(rawParam) && asNumber >= 0 && asNumber < list.length) {
      newList = list.filter((_, idx) => idx !== asNumber);
    } else {
      newList = list.filter((a) => a.trim().toLowerCase() !== rawParam.trim().toLowerCase());
    }

    if (newList.length === list.length) {
      res.status(404).json({ error: "Allergen not found." });
      return;
    }

    user.healthProfile.allergens = newList;
    user.markModified("healthProfile");
    await user.save();

    res.json({ allergens: user.healthProfile.allergens });
  } catch (err) {
    console.error("Delete allergen error:", err);
    res.status(500).json({ error: "Failed to delete allergen." });
  }
});

// ===================== ACTIVE MEDICATIONS CRUD =====================

// GET /api/auth/medications
router.get("/medications", requireAuth, async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }
  res.json({
    activeMedications: (user.activeMedications || []).map((m) => ({
      _id: String(m._id),
      drugName: m.drugName,
      dosageNotes: m.dosageNotes || "",
      isActive: m.isActive !== false,
    })),
  });
});

// POST /api/auth/medications
router.post("/medications", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const error = validateMedication(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }

    const user = await User.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    const drugName = req.body.drugName.trim();
    const dosageNotes = typeof req.body.dosageNotes === "string" ? req.body.dosageNotes.trim() : "";
    const isActive = req.body.isActive !== false;

    user.activeMedications.push({
      _id: new mongoose.Types.ObjectId(),
      drugName,
      dosageNotes,
      isActive,
    });
    user.markModified("activeMedications");
    await user.save();

    res.status(201).json({
      activeMedications: user.activeMedications.map((m) => ({
        _id: String(m._id),
        drugName: m.drugName,
        dosageNotes: m.dosageNotes || "",
        isActive: m.isActive !== false,
      })),
    });
  } catch (err) {
    console.error("Add medication error:", err);
    res.status(500).json({ error: "Failed to add medication." });
  }
});

// PUT /api/auth/medications/:id
router.put("/medications/:id", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const error = validateMedication(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }

    const user = await User.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    const targetId = req.params.id;
    const med = user.activeMedications.find((m) => String(m._id) === targetId);
    if (!med) {
      res.status(404).json({ error: "Medication not found." });
      return;
    }

    med.drugName = req.body.drugName.trim();
    med.dosageNotes = typeof req.body.dosageNotes === "string" ? req.body.dosageNotes.trim() : "";
    med.isActive = req.body.isActive !== false;

    user.markModified("activeMedications");
    await user.save();

    res.json({
      activeMedications: user.activeMedications.map((m) => ({
        _id: String(m._id),
        drugName: m.drugName,
        dosageNotes: m.dosageNotes || "",
        isActive: m.isActive !== false,
      })),
    });
  } catch (err) {
    console.error("Edit medication error:", err);
    res.status(500).json({ error: "Failed to update medication." });
  }
});

// DELETE /api/auth/medications/:id
router.delete("/medications/:id", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    const targetId = decodeURIComponent(req.params.id);
    const beforeLen = user.activeMedications.length;

    user.activeMedications = user.activeMedications.filter((m, idx) => {
      if (String(m._id) === targetId) return false;
      if (/^\d+$/.test(targetId) && idx === Number(targetId)) return false;
      if (m.drugName.trim().toLowerCase() === targetId.trim().toLowerCase()) return false;
      return true;
    });

    if (user.activeMedications.length === beforeLen) {
      res.status(404).json({ error: "Medication not found." });
      return;
    }

    user.markModified("activeMedications");
    await user.save();

    res.json({
      activeMedications: user.activeMedications.map((m) => ({
        _id: String(m._id),
        drugName: m.drugName,
        dosageNotes: m.dosageNotes || "",
        isActive: m.isActive !== false,
      })),
    });
  } catch (err) {
    console.error("Delete medication error:", err);
    res.status(500).json({ error: "Failed to delete medication." });
  }
});

export default router;
