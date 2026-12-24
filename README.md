# GilliNotRed

An iPhone-first web app for living with a contact allergy. List the chemicals you react to, and every product is checked against its ingredient list. When a product isn't safe, the app suggests safe products of the same type.

## What it does

- **Allergens** (Settings): each chemical can have other label names, e.g. Methylisothiazolinone = MIT, MI. Names of 5+ letters also match inside longer ingredient names, so "Paraben" catches "Methylparaben".
- **Categories** (Settings): add, rename or remove the groups used to filter products.
- **Search**: by product, brand, type, trait, barcode or ingredient.
- **Camera**: scan a barcode live, or take a photo. A photo is checked for a barcode first, then its label text is read on the device (tesseract.js) and matched to product names and brands.
- **Alternatives**: safe products of the same type, ranked by shared traits (e.g. waterproof, black). Other products in the same category are suggested only when no product of the same type is safe.

## Data (Firestore, project `gillinotred`)

| Path | Contents |
| --- | --- |
| `products/{id}` | name, brand, categoryId, kind, barcode, ingredients[], tags[] |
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
