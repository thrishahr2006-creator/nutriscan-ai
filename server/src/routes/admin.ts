import { Router, Response } from "express";
import { AuthRequest, requireAdmin, requireAuth } from "../middleware/auth";
import User from "../models/User";
import Scan from "../models/Scan";
import Ingredient from "../models/Ingredient";
import DrugFoodInteraction from "../models/DrugFoodInteraction";

const router = Router();

router.use(requireAuth, requireAdmin);

router.get("/stats", async (_req: AuthRequest, res: Response) => {
  const [users, scans, ingredients, interactions] = await Promise.all([
    User.countDocuments(),
    Scan.countDocuments(),
    Ingredient.countDocuments(),
    DrugFoodInteraction.countDocuments(),
  ]);
  res.json({ users, scans, ingredients, interactions });
});

router.get("/ingredients", async (_req: AuthRequest, res: Response) => {
  const ingredients = await Ingredient.find().sort({ canonicalName: 1 }).lean();
  res.json({ ingredients });
});

router.post("/ingredients", async (req: AuthRequest, res: Response) => {
  try {
    const item = await Ingredient.create(req.body);
    res.status(201).json({ ingredient: item });
  } catch (err: any) {
    res.status(400).json({ error: err.message || "Could not add ingredient." });
  }
});

router.get("/interactions", async (_req: AuthRequest, res: Response) => {
  const interactions = await DrugFoodInteraction.find().sort({ drugName: 1 }).lean();
  res.json({ interactions });
});

router.post("/interactions", async (req: AuthRequest, res: Response) => {
  try {
    const rule = await DrugFoodInteraction.create(req.body);
    res.status(201).json({ interaction: rule });
  } catch (err: any) {
    res.status(400).json({ error: err.message || "Could not add interaction rule." });
  }
});

export default router;
