# NutriDecode (Complete Full-Stack App)

Folders:
- `ai/` — Python FastAPI OCR service (`OpenCV`, `PaddleOCR`, `RapidFuzz`, INS/E-code extraction, normalized X-Ray bounding boxes)
- `node/` — Node.js + Express + TypeScript + MongoDB Atlas API (JWT auth, validation, Allergens & Active Medications CRUD, Drug–Food & Allergen clash engine, Silent Recipe Change Detector, Scan History, Admin routes)
- `rn/` — React Native (Expo + Web) app (Login/Signup validation, Bottom Navigation Bar, **Scan tab active immediately on login**, Loading overlays/skeletons/spinners, Allergens & Medications Add/Edit/Delete, X-Ray overlay, working Logout)

## 1. Run AI Service (`ai/`)
Use Python 3.11:
```bash
cd ai
python -m venv venv
# Windows PowerShell: .\venv\Scripts\Activate.ps1
# Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## 2. Run Node Backend (`node/`)
```bash
cd node
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI and a 64-char JWT_SECRET:
# node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
npm run seed
npm run dev
```
Default seeded admin account: `admin@nutridecode.local` / `admin123`.

## 3. Run React Native App (`rn/`)
Update `rn/src/config.ts` if testing on a physical phone (use your LAN IP or Render URL).
```bash
cd rn
npm install
npx expo start --web --clear
# Or for mobile:
npx expo start
# Or build Android APK via EAS:
eas build --platform android --profile preview
```

## Disclaimer
NutriDecode provides informational screening prompts only and is not medical advice, a diagnosis, or a food-safety guarantee.

## New in v2
- **Admin Console UI** (`rn/src/screens/AdminScreen.tsx`) — automatically shown in bottom nav for `admin` users (`admin@nutridecode.local` / `admin123`) to view stats and add ingredients or drug–food interaction rules.
- **Non-English Translation Step** (`ai/main.py`) — optional `deep-translator` English translation before `RapidFuzz` matching (falls back gracefully if offline).
- **Saved X-Ray Preview Thumbnails** — compressed base64 JPEG preview stored with each scan so **Ingredient X-Ray** bounding boxes remain visible inside **Home** scan history.
- **Expanded Seed Database** — 102 common ingredients & INS/E-codes and 21 OpenFDA-referenced drug–food interaction rules.

## New in v3
- **Global Toast Notifications** (`rn/src/components/ToastProvider.tsx`) — auto-dismissing green success, red error, and blue info banners wired to Login, Sign Up, Logout, Allergens Add/Edit/Delete, Medications Add/Edit/Delete, Scan Analyze, Scan Delete, Backend Status Check, and Admin Add Ingredient / Add Interaction Rule actions.

## New in v4
- **Branded App Icon & Startup Splash Screen** (`rn/assets/icon.png`, `rn/src/components/SplashScreenView.tsx`) — configured in `rn/app.json` for launcher icon, Android adaptive icon, and native splash, and shown on screen at launch (1.4s minimum) and on the Login/Sign Up screen.
