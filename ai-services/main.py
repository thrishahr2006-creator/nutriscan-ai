import base64
import json
import re
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from rapidfuzz import fuzz, process

app = FastAPI(title="NutriDecode AI Service", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Lazy-loaded PaddleOCR instances keyed by language code
_ocr_instances: Dict[str, Any] = {}


def get_ocr(lang: str = "en"):
    lang_code = (lang or "en").strip().lower()
    if lang_code not in _ocr_instances:
        from paddleocr import PaddleOCR

        _ocr_instances[lang_code] = PaddleOCR(
            use_angle_cls=True,
            lang=lang_code,
            show_log=False,
        )
    return _ocr_instances[lang_code]


# Starter knowledge base (overridden dynamically when Node sends DB ingredients)
DEFAULT_INGREDIENTS: List[Dict[str, Any]] = [
    {"canonicalName": "Wheat Flour", "aliases": ["maida", "refined wheat flour", "atta", "whole wheat flour"], "insCode": None, "category": "Grain", "novaLevel": 1, "riskLevel": "low", "allergenTags": ["gluten", "wheat"]},
    {"canonicalName": "Sugar", "aliases": ["sucrose", "cane sugar", "invert sugar", "added sugar", "dextrose", "liquid glucose", "fructose"], "insCode": None, "category": "Sweetener", "novaLevel": 3, "riskLevel": "moderate", "allergenTags": []},
    {"canonicalName": "Palm Oil", "aliases": ["edible vegetable oil palm", "palm oil", "palmolein", "refined palm oil"], "insCode": None, "category": "Fat / Oil", "novaLevel": 3, "riskLevel": "moderate", "allergenTags": []},
    {"canonicalName": "Milk Solids", "aliases": ["milk powder", "skimmed milk powder", "whey powder", "whole milk powder", "dairy solids", "lactose"], "insCode": None, "category": "Dairy", "novaLevel": 2, "riskLevel": "low", "allergenTags": ["milk", "dairy", "lactose"]},
    {"canonicalName": "Soy Lecithin", "aliases": ["soya lecithin", "lecithin", "emulsifier 322", "e322", "ins 322"], "insCode": "INS 322", "category": "Emulsifier", "novaLevel": 4, "riskLevel": "low", "allergenTags": ["soy", "soya"]},
    {"canonicalName": "Monosodium Glutamate", "aliases": ["msg", "flavour enhancer 621", "e621", "ins 621", "ajinomoto"], "insCode": "INS 621", "category": "Flavour Enhancer", "novaLevel": 4, "riskLevel": "moderate", "allergenTags": []},
    {"canonicalName": "Salt", "aliases": ["iodised salt", "iodized salt", "sodium chloride", "common salt", "sea salt"], "insCode": None, "category": "Seasoning", "novaLevel": 2, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Peanuts", "aliases": ["peanut", "groundnut", "groundnuts", "arachis"], "insCode": None, "category": "Nut / Legume", "novaLevel": 1, "riskLevel": "low", "allergenTags": ["peanuts", "nuts"]},
    {"canonicalName": "Tree Nuts", "aliases": ["almond", "almonds", "cashew", "cashews", "walnut", "pistachio", "hazelnut"], "insCode": None, "category": "Nut", "novaLevel": 1, "riskLevel": "low", "allergenTags": ["tree nuts", "nuts"]},
    {"canonicalName": "Egg", "aliases": ["egg powder", "whole egg", "egg white", "egg yolk", "albumen"], "insCode": None, "category": "Animal Protein", "novaLevel": 1, "riskLevel": "low", "allergenTags": ["egg", "eggs"]},
    {"canonicalName": "Sodium Benzoate", "aliases": ["preservative 211", "e211", "ins 211"], "insCode": "INS 211", "category": "Preservative", "novaLevel": 4, "riskLevel": "moderate", "allergenTags": []},
    {"canonicalName": "Citric Acid", "aliases": ["acidity regulator 330", "e330", "ins 330"], "insCode": "INS 330", "category": "Acidity Regulator", "novaLevel": 4, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Tartrazine", "aliases": ["colour 102", "yellow 5", "e102", "ins 102"], "insCode": "INS 102", "category": "Colour", "novaLevel": 4, "riskLevel": "high", "allergenTags": []},
    {"canonicalName": "Sunset Yellow FCF", "aliases": ["e110", "ins 110", "yellow 6"], "insCode": "INS 110", "category": "Colour", "novaLevel": 4, "riskLevel": "high", "allergenTags": []},
    {"canonicalName": "Sodium Metabisulfite", "aliases": ["preservative 223", "e223", "ins 223", "sulphites", "sulfites"], "insCode": "INS 223", "category": "Preservative", "novaLevel": 4, "riskLevel": "high", "allergenTags": ["sulfites"]},
    {"canonicalName": "Aspartame", "aliases": ["e951", "ins 951", "artificial sweetener"], "insCode": "INS 951", "category": "Sweetener", "novaLevel": 4, "riskLevel": "moderate", "allergenTags": ["phenylalanine"]},
    {"canonicalName": "Potassium Sorbate", "aliases": ["e202", "ins 202"], "insCode": "INS 202", "category": "Preservative", "novaLevel": 4, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Sodium Bicarbonate", "aliases": ["baking soda", "raising agent 500", "ins 500", "e500"], "insCode": "INS 500", "category": "Raising Agent", "novaLevel": 2, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Maltodextrin", "aliases": ["malto dextrin", "corn maltodextrin"], "insCode": None, "category": "Thickener / Filler", "novaLevel": 4, "riskLevel": "moderate", "allergenTags": []},
    {"canonicalName": "High Fructose Corn Syrup", "aliases": ["hfcs", "corn syrup"], "insCode": None, "category": "Sweetener", "novaLevel": 4, "riskLevel": "high", "allergenTags": []},
    {"canonicalName": "Garlic Powder", "aliases": ["garlic", "dehydrated garlic"], "insCode": None, "category": "Spice", "novaLevel": 1, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Onion Powder", "aliases": ["onion", "dehydrated onion"], "insCode": None, "category": "Spice", "novaLevel": 1, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Chilli Powder", "aliases": ["red chilli", "red chili", "paprika", "cayenne"], "insCode": None, "category": "Spice", "novaLevel": 1, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Turmeric", "aliases": ["haldi", "curcumin", "ins 100", "e100"], "insCode": "INS 100", "category": "Spice / Colour", "novaLevel": 1, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Cocoa Solids", "aliases": ["cocoa powder", "cocoa mass", "cocoa butter", "chocolate"], "insCode": None, "category": "Flavouring", "novaLevel": 3, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Caffeine", "aliases": ["coffee extract", "guarana", "cola nut"], "insCode": None, "category": "Stimulant", "novaLevel": 4, "riskLevel": "moderate", "allergenTags": []},
    {"canonicalName": "Sesame", "aliases": ["sesame seeds", "til", "tahini"], "insCode": None, "category": "Seed", "novaLevel": 1, "riskLevel": "low", "allergenTags": ["sesame"]},
    {"canonicalName": "Mustard", "aliases": ["mustard seeds", "mustard oil", "rai"], "insCode": None, "category": "Seed / Spice", "novaLevel": 1, "riskLevel": "low", "allergenTags": ["mustard"]},
    {"canonicalName": "TBHQ", "aliases": ["tertiary butylhydroquinone", "ins 319", "e319"], "insCode": "INS 319", "category": "Antioxidant", "novaLevel": 4, "riskLevel": "high", "allergenTags": []},
    {"canonicalName": "BHA", "aliases": ["butylated hydroxyanisole", "ins 320", "e320"], "insCode": "INS 320", "category": "Antioxidant", "novaLevel": 4, "riskLevel": "high", "allergenTags": []},
    {"canonicalName": "Spinach", "aliases": ["palak", "dried spinach", "leafy greens"], "insCode": None, "category": "Vegetable", "novaLevel": 1, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Grapefruit", "aliases": ["grapefruit juice", "grapefruit extract"], "insCode": None, "category": "Fruit", "novaLevel": 1, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Cheese", "aliases": ["cheddar cheese", "aged cheese", "parmesan", "cheese powder"], "insCode": None, "category": "Dairy", "novaLevel": 3, "riskLevel": "low", "allergenTags": ["milk", "dairy", "lactose"]},
    {"canonicalName": "Barley", "aliases": ["barley malt", "malt extract", "malted barley"], "insCode": None, "category": "Grain", "novaLevel": 2, "riskLevel": "low", "allergenTags": ["gluten", "barley"]},
    {"canonicalName": "Oats", "aliases": ["rolled oats", "oat flour"], "insCode": None, "category": "Grain", "novaLevel": 1, "riskLevel": "low", "allergenTags": ["oats", "gluten"]},
    {"canonicalName": "Yeast Extract", "aliases": ["autolyzed yeast", "hydrolyzed yeast"], "insCode": None, "category": "Flavour Enhancer", "novaLevel": 4, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Potassium Chloride", "aliases": ["ins 508", "e508", "salt substitute"], "insCode": "INS 508", "category": "Mineral Salt", "novaLevel": 3, "riskLevel": "moderate", "allergenTags": []},
    {"canonicalName": "Calcium Carbonate", "aliases": ["ins 170", "e170", "calcium"], "insCode": "INS 170", "category": "Mineral / Stabilizer", "novaLevel": 3, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Guar Gum", "aliases": ["ins 412", "e412", "stabilizer 412"], "insCode": "INS 412", "category": "Thickener", "novaLevel": 4, "riskLevel": "low", "allergenTags": []},
    {"canonicalName": "Xanthan Gum", "aliases": ["ins 415", "e415"], "insCode": "INS 415", "category": "Thickener", "novaLevel": 4, "riskLevel": "low", "allergenTags": []},
]

INS_CODE_REGEX = re.compile(r"\b(?:INS|E)\s*-?\s*(\d{3,4}[a-z]?)\b", re.IGNORECASE)


def preprocess_image(image_bytes: bytes) -> Tuple[np.ndarray, np.ndarray, int, int]:
    np_arr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="Invalid or unreadable image file.")

    h, w = img.shape[:2]
    max_side = 1600
    if max(h, w) > max_side:
        scale = max_side / float(max(h, w))
        img = cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)
    denoised = cv2.bilateralFilter(enhanced, 5, 40, 40)
    processed = cv2.cvtColor(denoised, cv2.COLOR_GRAY2BGR)
    out_h, out_w = processed.shape[:2]
    return processed, img, out_w, out_h


def normalize_bbox(poly: List[List[float]], img_w: int, img_h: int) -> Dict[str, float]:
    xs = [p[0] for p in poly]
    ys = [p[1] for p in poly]
    x_min = max(0.0, min(xs) / max(img_w, 1))
    y_min = max(0.0, min(ys) / max(img_h, 1))
    x_max = min(1.0, max(xs) / max(img_w, 1))
    y_max = min(1.0, max(ys) / max(img_h, 1))
    return {
        "x": round(x_min, 4),
        "y": round(y_min, 4),
        "w": round(max(0.01, x_max - x_min), 4),
        "h": round(max(0.01, y_max - y_min), 4),
    }


def split_ingredient_tokens(raw_lines: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    tokens: List[Dict[str, Any]] = []
    ignore_prefixes = ("ingredients", "contains", "may contain", "allergen", "manufactured", "marketed", "net weight", "best before", "mrp", "batch")

    for line in raw_lines:
        text = line["text"].strip()
        if not text:
            continue

        # Remove leading "Ingredients:" label if present
        cleaned = re.sub(r"^\s*ingredients?\s*[:\-]\s*", "", text, flags=re.IGNORECASE).strip()
        if not cleaned:
            continue

        parts = re.split(r"[,;()•|]+", cleaned)
        for part in parts:
            t = re.sub(r"\s+", " ", part).strip(" .:-[]*")
            if len(t) < 2:
                continue
            low = t.lower()
            if any(low.startswith(p) and len(low) <= len(p) + 4 for p in ignore_prefixes):
                continue
            # Skip pure numbers/prices
            if re.fullmatch(r"[\d\s.%/:]+", t):
                continue
            tokens.append({"text": t, "ocrConfidence": line["confidence"], "bbox": line["bbox"]})

    return tokens


def build_lookup_index(ingredients: List[Dict[str, Any]]):
    alias_map: Dict[str, Dict[str, Any]] = {}
    ins_map: Dict[str, Dict[str, Any]] = {}

    for item in ingredients:
        canonical = str(item.get("canonicalName", "")).strip()
        if not canonical:
            continue
        alias_map[canonical.lower()] = item
        for alias in item.get("aliases", []) or []:
            a = str(alias).strip().lower()
            if a:
                alias_map[a] = item
        ins_code = item.get("insCode")
        if ins_code:
            m = INS_CODE_REGEX.search(str(ins_code))
            if m:
                ins_map[m.group(1).lower()] = item

    return alias_map, list(alias_map.keys()), ins_map


def match_token(
    token: Dict[str, Any],
    alias_map: Dict[str, Dict[str, Any]],
    alias_keys: List[str],
    ins_map: Dict[str, Dict[str, Any]],
) -> Dict[str, Any]:
    raw_text = token["text"]
    low = raw_text.lower()

    # 1. Exact INS / E-code match
    ins_match = INS_CODE_REGEX.search(raw_text)
    if ins_match:
        code_num = ins_match.group(1).lower()
        if code_num in ins_map:
            ing = ins_map[code_num]
            return {
                "rawText": raw_text,
                "canonicalName": ing["canonicalName"],
                "insCode": ing.get("insCode") or f"INS {code_num.upper()}",
                "category": ing.get("category", "Additive"),
                "novaLevel": ing.get("novaLevel", 4),
                "riskLevel": ing.get("riskLevel", "moderate"),
                "allergenTags": ing.get("allergenTags", []),
                "matchConfidence": 100.0,
                "matchStatus": "matched",
                "ocrConfidence": token["ocrConfidence"],
                "bbox": token["bbox"],
            }

    # 2. Fuzzy match via RapidFuzz token_sort_ratio
    if alias_keys:
        best = process.extractOne(low, alias_keys, scorer=fuzz.token_sort_ratio)
        if best:
            matched_alias, score, _ = best
            ing = alias_map[matched_alias]
            if score >= 82:
                status = "matched"
            elif score >= 65:
                status = "needs_review"
            else:
                status = "unmatched"

            if status != "unmatched":
                return {
                    "rawText": raw_text,
                    "canonicalName": ing["canonicalName"],
                    "insCode": ing.get("insCode"),
                    "category": ing.get("category", "Other"),
                    "novaLevel": ing.get("novaLevel", 2),
                    "riskLevel": ing.get("riskLevel", "low"),
                    "allergenTags": ing.get("allergenTags", []),
                    "matchConfidence": round(float(score), 1),
                    "matchStatus": status,
                    "ocrConfidence": token["ocrConfidence"],
                    "bbox": token["bbox"],
                }

    # 3. Always return unmatched tokens too so nothing disappears silently
    return {
        "rawText": raw_text,
        "canonicalName": raw_text,
        "insCode": f"INS {ins_match.group(1).upper()}" if ins_match else None,
        "category": "Unclassified",
        "novaLevel": 0,
        "riskLevel": "unknown",
        "allergenTags": [],
        "matchConfidence": 0.0,
        "matchStatus": "unmatched",
        "ocrConfidence": token["ocrConfidence"],
        "bbox": token["bbox"],
    }



def make_preview_data_url(img: np.ndarray, max_width: int = 640, quality: int = 65) -> str:
    h, w = img.shape[:2]
    if w > max_width:
        scale = max_width / float(w)
        preview = cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    else:
        preview = img
    ok, buf = cv2.imencode(".jpg", preview, [int(cv2.IMWRITE_JPEG_QUALITY), quality])
    if not ok:
        return ""
    b64 = base64.b64encode(buf.tobytes()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def translate_to_english(text: str, lang: str) -> str:
    clean = (text or "").strip()
    if not clean or (lang or "en").strip().lower() in ("en", "english"):
        return clean
    try:
        from deep_translator import GoogleTranslator
        translated = GoogleTranslator(source="auto", target="en").translate(clean)
        return translated or clean
    except Exception:
        # Graceful fallback if offline or package missing
        return clean


@app.get("/health")
def health():
    return {"status": "ok", "service": "nutridecode-ai", "defaultIngredientCount": len(DEFAULT_INGREDIENTS)}


@app.post("/analyze-label")
async def analyze_label(
    image: UploadFile = File(...),
    lang: str = Form("en"),
    ingredients_json: Optional[str] = Form(None),
):
    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image is empty.")

    processed_img, preview_src, img_w, img_h = preprocess_image(image_bytes)

    ingredients_list = DEFAULT_INGREDIENTS
    if ingredients_json:
        try:
            parsed = json.loads(ingredients_json)
            if isinstance(parsed, list) and len(parsed) > 0:
                ingredients_list = parsed
        except json.JSONDecodeError:
            pass

    ocr = get_ocr(lang)
    result = ocr.ocr(processed_img, cls=True)

    raw_lines: List[Dict[str, Any]] = []
    if result and result[0]:
        for entry in result[0]:
            poly, (text, conf) = entry[0], entry[1]
            raw_lines.append({
                "text": str(text),
                "confidence": round(float(conf) * 100, 1),
                "bbox": normalize_bbox(poly, img_w, img_h),
            })

    raw_ocr_text = " ".join(line["text"] for line in raw_lines).strip()
    translated_text = translate_to_english(raw_ocr_text, lang)
    if lang.strip().lower() not in ("en", "english"):
        for line in raw_lines:
            line["text"] = translate_to_english(line["text"], lang)
    tokens = split_ingredient_tokens(raw_lines)
    alias_map, alias_keys, ins_map = build_lookup_index(ingredients_list)

    detected: List[Dict[str, Any]] = []
    seen = set()
    for token in tokens:
        matched = match_token(token, alias_map, alias_keys, ins_map)
        dedupe_key = (matched["canonicalName"].lower(), matched["matchStatus"])
        if dedupe_key in seen and matched["matchStatus"] == "matched":
            continue
        seen.add(dedupe_key)
        detected.append(matched)

    return {
        "language": lang,
        "rawOcrText": raw_ocr_text,
        "translatedText": translated_text,
        "imageDataUrl": make_preview_data_url(preview_src),
        "lineCount": len(raw_lines),
        "tokenCount": len(detected),
        "detectedIngredients": detected,
    }
