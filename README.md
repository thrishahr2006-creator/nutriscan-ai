# NutriDecode (Complete Full-Stack App)

Folders:
- `ai-services/` — Python FastAPI OCR service (`OpenCV`, `PaddleOCR`, `RapidFuzz`, INS/E-code extraction, normalized X-Ray bounding boxes)
- `server/` — Node.js + Express + TypeScript + MongoDB Atlas API (JWT auth, validation, Allergens & Active Medications CRUD, Drug–Food & Allergen clash engine, Silent Recipe Change Detector, Scan History, Admin routes)
- `mobile/` — React Native (Expo + Web) app (Login/Signup validation, Bottom Navigation Bar, **Scan tab active immediately on login**, Loading overlays/skeletons/spinners, Allergens & Medications Add/Edit/Delete, X-Ray overlay, working Logout)

## Disclaimer
NutriScan AI provides informational screening prompts only and is not medical advice, a diagnosis, or a food-safety guarantee.
