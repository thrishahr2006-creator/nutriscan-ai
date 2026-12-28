import { Router, Response } from "express";
import multer from "multer";
import axios from "axios";
import FormData from "form-data";
import { AuthRequest, requireAuth } from "../middleware/auth";
import User from "../models/User";
import Ingredient from "../models/Ingredient";
import DrugFoodInteraction from "../models/DrugFoodInteraction";
import Product from "../models/Product";
import Scan, {
  IAllergenAlert,
  IDetectedIngredient,
  IMedicationAlert,
  IRecipeChanges,
} from "../models/Scan";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const DISCLAIMER =
  "Informational only. This analysis is not medical advice, a diagnosis, or a food-safety guarantee. Always verify physical product labels and consult a healthcare professional.";

function computeRecipeChanges(
  previousNames: string[],
  currentNames: string[]
): IRecipeChanges {
  if (!previousNames.length) {
    return { hasPreviousScan: false, added: [], removed: [], reordered: false };
  }
  const prevSet = new Set(previousNames.map((n) => n.toLowerCase()));
  const currSet = new Set(currentNames.map((n) => n.toLowerCase()));

  const added = currentNames.filter((n) => !prevSet.has(n.toLowerCase()));
  const removed = previousNames.filter((n) => !currSet.has(n.toLowerCase()));

  const commonPrev = previousNames.filter((n) => currSet.has(n.toLowerCase())).map((n) => n.toLowerCase());
  const commonCurr = currentNames.filter((n) => prevSet.has(n.toLowerCase())).map((n) => n.toLowerCase());
  const reordered =
    commonPrev.length === commonCurr.length &&
    commonPrev.some((item, idx) => item !== commonCurr[idx]);

  return { hasPreviousScan: true, added, removed, reordered };
}

// POST /api/scans/analyze
router.post(
  "/analyze",
  requireAuth,
  upload.single("image"),
  async (req: AuthRequest, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: "Please upload or capture an ingredient label photo." });
        return;
      }

      const user = await User.findById(req.user!.userId);
      if (!user) {
        res.status(404).json({ error: "User not found." });
        return;
      }

      const productName =
        typeof req.body.productName === "string" && req.body.productName.trim()
          ? req.body.productName.trim()
          : "Untitled Product";
      const lang =
        typeof req.body.lang === "string" && req.body.lang.trim()
          ? req.body.lang.trim().toLowerCase()
          : "en";

      // Load ingredient catalog & drug-food rules from MongoDB
      const [dbIngredients, dbInteractions] = await Promise.all([
        Ingredient.find({}).lean(),
        DrugFoodInteraction.find({}).lean(),
      ]);

      // Send image + catalog to FastAPI AI service
      const aiBaseUrl = (process.env.AI_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
      const form = new FormData();
      form.append("image", req.file.buffer, {
        filename: req.file.originalname || "label.jpg",
        contentType: req.file.mimetype || "image/jpeg",
      });
      form.append("lang", lang);
      if (dbIngredients.length > 0) {
        form.append("ingredients_json", JSON.stringify(dbIngredients));
      }

      const aiRes = await axios.post(`${aiBaseUrl}/analyze-label`, form, {
        headers: form.getHeaders(),
        timeout: 60000,
      });

      const rawOcrText: string = aiRes.data?.rawOcrText || "";
      const translatedText: string = aiRes.data?.translatedText || rawOcrText;
      const imageDataUrl: string = aiRes.data?.imageDataUrl || "";
      const rawDetected: IDetectedIngredient[] = aiRes.data?.detectedIngredients || [];

      const userAllergens = (user.healthProfile?.allergens || [])
        .map((a) => a.trim())
        .filter(Boolean);
      const activeMeds = (user.activeMedications || []).filter((m) => m.isActive !== false);

      const allergenAlerts: IAllergenAlert[] = [];
      const medicationAlerts: IMedicationAlert[] = [];
      const seenAllergenKey = new Set<string>();
      const seenMedKey = new Set<string>();

      // Cross-check every detected ingredient against user allergens & active medications
      const detectedIngredients: IDetectedIngredient[] = rawDetected.map((ing) => {
        const haystacks = [
          ing.canonicalName,
          ing.rawText,
          ing.category,
          ...(ing.allergenTags || []),
        ]
          .filter(Boolean)
          .map((s) => String(s).toLowerCase());

        let flagSeverity: "none" | "review" | "moderate" | "high" =
          ing.matchStatus === "needs_review" ? "review" : "none";

        // 1. Allergen clash check
        for (const allergen of userAllergens) {
          const alLow = allergen.toLowerCase();
          const matchedAllergen = haystacks.some(
            (h) => h.includes(alLow) || alLow.includes(h)
          );
          if (matchedAllergen) {
            const key = `${alLow}::${ing.canonicalName.toLowerCase()}`;
            if (!seenAllergenKey.has(key)) {
              seenAllergenKey.add(key);
              allergenAlerts.push({
                allergen,
                ingredient: ing.canonicalName,
                severity: "high",
                message: `Matches your saved allergen "${allergen}".`,
              });
            }
            flagSeverity = "high";
          }
        }

        // 2. Active medication <-> food/ingredient clash check
        for (const med of activeMeds) {
          const medLow = med.drugName.trim().toLowerCase();
          for (const rule of dbInteractions) {
            const ruleDrug = rule.drugName.trim().toLowerCase();
            if (!medLow.includes(ruleDrug) && !ruleDrug.includes(medLow)) continue;

            const ruleTarget = rule.ingredientOrTag.trim().toLowerCase();
            const hitsIngredient = haystacks.some(
              (h) => h.includes(ruleTarget) || ruleTarget.includes(h)
            );
            if (!hitsIngredient) continue;

            const key = `${med.drugName.toLowerCase()}::${ing.canonicalName.toLowerCase()}::${ruleTarget}`;
            if (!seenMedKey.has(key)) {
              seenMedKey.add(key);
              medicationAlerts.push({
                drugName: med.drugName,
                ingredient: ing.canonicalName,
                severity: rule.severity,
                warning: rule.warning,
                sourceReference: rule.sourceReference,
              });
            }

            if (rule.severity === "high") {
              flagSeverity = "high";
            } else if (rule.severity === "moderate" && flagSeverity !== "high") {
              flagSeverity = "moderate";
            }
          }
        }

        if (flagSeverity === "none" && ing.riskLevel === "high") {
          flagSeverity = "moderate";
        }

        return { ...ing, flagSeverity };
      });

      // Fallback raw-OCR allergen scan in case OCR text caught an allergen as a longer phrase
      const ocrLow = rawOcrText.toLowerCase();
      for (const allergen of userAllergens) {
        const alLow = allergen.toLowerCase();
        if (alLow.length >= 3 && ocrLow.includes(alLow)) {
          const alreadyFlagged = allergenAlerts.some(
            (a) => a.allergen.toLowerCase() === alLow
          );
          if (!alreadyFlagged) {
            allergenAlerts.push({
              allergen,
              ingredient: allergen,
              severity: "high",
              message: `Found "${allergen}" directly in the scanned label text.`,
            });
          }
        }
      }

      // Compute overall risk & max NOVA processing level
      let maxNovaLevel = 0;
      for (const ing of detectedIngredients) {
        if (typeof ing.novaLevel === "number" && ing.novaLevel > maxNovaLevel) {
          maxNovaLevel = ing.novaLevel;
        }
      }

      let overallRisk: "low" | "moderate" | "high" = "low";
      if (
        allergenAlerts.length > 0 ||
        medicationAlerts.some((m) => m.severity === "high")
      ) {
        overallRisk = "high";
      } else if (
        medicationAlerts.some((m) => m.severity === "moderate") ||
        detectedIngredients.some((i) => i.riskLevel === "high" || i.riskLevel === "moderate")
      ) {
        overallRisk = "moderate";
      }

      // Silent Recipe Change Detector
      const normalizedName = productName.toLowerCase();
      const currentIngredientNames = detectedIngredients
        .filter((i) => i.matchStatus !== "unmatched" || i.rawText.length >= 3)
        .map((i) => i.canonicalName);

      let recipeChanges: IRecipeChanges = {
        hasPreviousScan: false,
        added: [],
        removed: [],
        reordered: false,
      };

      if (normalizedName !== "untitled product") {
        const existingProduct = await Product.findOne({
          userId: user._id,
          normalizedName,
        });
        if (existingProduct) {
          recipeChanges = computeRecipeChanges(
            existingProduct.latestIngredients,
            currentIngredientNames
          );
          existingProduct.latestIngredients = currentIngredientNames;
          existingProduct.scanCount += 1;
          existingProduct.lastScannedAt = new Date();
          await existingProduct.save();
        } else {
          await Product.create({
            userId: user._id,
            normalizedName,
            displayName: productName,
            latestIngredients: currentIngredientNames,
            scanCount: 1,
            lastScannedAt: new Date(),
          });
        }
      }

      const scan = await Scan.create({
        userId: user._id,
        productName,
        language: lang,
        rawOcrText,
        translatedText,
        imageDataUrl,
        detectedIngredients,
        allergenAlerts,
        medicationAlerts,
        recipeChanges,
        overallRisk,
        maxNovaLevel,
        disclaimer: DISCLAIMER,
      });

      res.status(201).json({ scan });
    } catch (err: any) {
      console.error("Analyze scan error:", err?.response?.data || err.message);
      const isAiDown =
        err.code === "ECONNREFUSED" || err.code === "ENOTFOUND" || err.code === "ECONNABORTED";
      if (isAiDown) {
        res.status(503).json({
          error: "AI OCR service is unreachable. Make sure the FastAPI server is running on port 8000.",
        });
        return;
      }
      res.status(500).json({ error: "Failed to analyze ingredient label." });
    }
  }
);

// GET /api/scans
router.get("/", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const scans = await Scan.find({ userId: req.user!.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ scans });
  } catch {
    res.status(500).json({ error: "Failed to load scan history." });
  }
});

// GET /api/scans/:id
router.get("/:id", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const scan = await Scan.findOne({ _id: req.params.id, userId: req.user!.userId }).lean();
    if (!scan) {
      res.status(404).json({ error: "Scan not found." });
      return;
    }
    res.json({ scan });
  } catch {
    res.status(500).json({ error: "Failed to fetch scan details." });
  }
});

// DELETE /api/scans/:id
router.delete("/:id", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const deleted = await Scan.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      res.status(404).json({ error: "Scan not found." });
      return;
    }
    res.json({ ok: true, id: req.params.id });
  } catch {
    res.status(500).json({ error: "Failed to delete scan." });
  }
});

export default router;
