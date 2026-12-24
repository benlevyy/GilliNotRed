# GilliNotRed

An iPhone-first web app for living with a contact allergy. List the chemicals you react to, scan or search for a product, and the app finds its ingredient list online and tells you which ingredients you can't use. When a product isn't safe, it finds safe products of the same type.

## What it does

- **Allergens** (Settings): each chemical can have other label names, e.g. Methylisothiazolinone = MIT, MI. Names of 5+ letters also match inside longer ingredient names, so "Paraben" catches "Methylparaben".
- **Categories** (Settings): add, rename or remove the groups used to filter products.
- **Search**: by product, brand, type, trait, barcode or ingredient, with **Search online** when it isn't saved yet. Sort by A to Z, Z to A, not safe first or safe first, within any category.
- **Camera**: scan a barcode live, or take a photo. Unknown barcodes are looked up automatically. A photo without a readable barcode goes to Google AI, which identifies the product and reads the ingredient list if it's visible.
- **Verdict**: unsafe products list each bad ingredient as printed on the label and which of your allergens it is.
- **Alternatives**: safe products of the same type, ranked by shared traits. If a product isn't safe and fewer than 3 safe ones like it are saved, the app searches online for more, once, automatically.

## Online lookup (`functions/`)

A Cloud Function (`lookup`, us-central1) finds products and ingredient lists:

1. Barcodes: Open Beauty Facts, Open Products Facts and Open Food Facts. A database list is tidied by Gemini (scanning errors, merged items) without adding ingredients.
2. Otherwise Gemini (`gemini-3.8-flash` on Vertex AI in this project) with Google Search. It's told to return no ingredients rather than guess.

Each product records where its ingredients came from (`source`, `sourceUrl`, `confidence`), shown under the ingredient list. The function only answers Firebase users whose ID is in `functions/env.yaml` (keep it in step with `firestore.rules`). Deploy changes with `npm run deploy:functions`.

## Data (Firestore, project `gillinotred`)

| Path | Contents |
| --- | --- |
| `products/{id}` | name, brand, categoryId, kind, barcode, ingredients[], tags[], source, sourceUrl, confidence, imageUrl, altSearchedAt |
| `catalog/settings` | `categories[]` |
| `users/{uid}` | `allergens[]` (private to each person) |

Sign-in is email and password (Firebase Auth). New accounts get a verification email, and the rules only allow the Firebase user IDs listed in `firestore.rules`. Firestore keeps a copy on the device, so the app opens offline.

## Run

Create `.env.local` (not committed) with the Firebase web config from the Firebase console (Project settings > Your apps):

```sh
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=gillinotred.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=gillinotred
VITE_FIREBASE_STORAGE_BUCKET=gillinotred.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

The API key is restricted in Google Cloud to the app's sites (gillinotred.web.app, gillinotred.firebaseapp.com, localhost:5173 and the Mac's LAN address for `dev:phone`). Add a referrer there if you serve the app from somewhere new.

```sh
npm install
npm run dev            # http://localhost:5173
open "http://localhost:5173/?demo"   # sample data in memory, no sign-in, nothing saved
npm run dev:phone      # HTTPS on your network so the iPhone camera works
npm run deploy         # build and publish to https://gillinotred.web.app (uses your gcloud login)
```

Update Firestore rules after editing `firestore.rules`:

```sh
npx firebase-tools deploy --only firestore:rules   # or re-run the Rules API calls
```
