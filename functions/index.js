// GilliNotRed product lookup. Finds products and their ingredient lists on the internet:
// first in the Open Facts databases, then with Gemini plus Google Search.
//
// POST { mode: 'barcode', barcode, categories }
// POST { mode: 'photo', image (base64), mimeType, categories }
// POST { mode: 'text', query, categories }
// POST { mode: 'alternatives', product: { name, brand, kind }, allergens: [{ name, aliases }], exclude: [names], categories }
// -> { products: Draft[] }
//
// Callers must send a Firebase ID token for an allowed user ID (same list as firestore.rules).

import functions from '@google-cloud/functions-framework';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleAuth } from 'google-auth-library';

initializeApp();

const PROJECT = process.env.PROJECT_ID || 'gillinotred';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const ALLOWED_UIDS = list(process.env.ALLOWED_UIDS);
const ORIGINS = [
  /^https:\/\/gillinotred\.(web\.app|firebaseapp\.com)$/,
  /^https?:\/\/localhost(:\d+)?$/,
  /^https?:\/\/(\d{1,3}\.){3}\d{1,3}(:\d+)?$/,
];
const UA = 'GilliNotRed/1.0 (personal allergy checker)';
const googleAuth = new GoogleAuth({ scopes: 'https://www.googleapis.com/auth/cloud-platform' });

function list(v) {
  return (v || '').split(',').map((s) => s.trim()).filter(Boolean);
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

functions.http('lookup', async (req, res) => {
  const origin = req.get('origin') || '';
  if (ORIGINS.some((r) => r.test(origin))) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.set('Access-Control-Allow-Methods', 'POST');
    res.set('Access-Control-Max-Age', '3600');
  }
  if (req.method === 'OPTIONS') return res.status(204).send('');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });

  try {
    await authorize(req);
    const body = req.body || {};
    const categories = Array.isArray(body.categories) ? body.categories.map(String).slice(0, 50) : [];
    let products;
    switch (body.mode) {
      case 'barcode':
        products = await byBarcode(String(body.barcode || '').replace(/\D/g, ''), categories);
        break;
      case 'photo':
        products = await byPhoto(String(body.image || ''), String(body.mimeType || 'image/jpeg'), categories);
        break;
      case 'text':
        products = await byText(String(body.query || '').slice(0, 200), categories);
        break;
      case 'alternatives':
        products = await alternatives(body, categories);
        break;
      default:
        throw new HttpError(400, 'Unknown mode.');
    }
    res.json({ products });
  } catch (e) {
    console.error(e);
    res.status(e.status || 502).json({ error: e.status ? e.message : 'The lookup failed. Try again in a moment.' });
  }
});

async function authorize(req) {
  const m = /^Bearer (.+)$/.exec(req.get('authorization') || '');
  if (!m) throw new HttpError(401, 'Sign in first.');
  let t;
  try {
    t = await getAuth().verifyIdToken(m[1]);
  } catch {
    throw new HttpError(401, 'Your sign-in expired. Sign in again.');
  }
  if (!ALLOWED_UIDS.includes(t.uid)) throw new HttpError(403, 'This account does not have access.');
}

// ---------- Open Facts databases (free, community-maintained) ----------

const OPEN_FACTS = [
  ['Open Beauty Facts', 'https://world.openbeautyfacts.org'],
  ['Open Products Facts', 'https://world.openproductsfacts.org'],
  ['Open Food Facts', 'https://world.openfoodfacts.org'],
];

async function openFacts(barcode) {
  const fields = 'product_name,product_name_en,brands,ingredients_text_en,ingredients_text,categories,image_front_small_url';
  const results = await Promise.all(
    OPEN_FACTS.map(async ([source, base]) => {
      try {
        const r = await fetch(`${base}/api/v2/product/${barcode}?fields=${fields}`, {
          headers: { 'User-Agent': UA },
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok) return null;
        const d = await r.json();
        if (d.status !== 1 || !d.product) return null;
        const p = d.product;
        return {
          source,
          sourceUrl: `${base}/product/${barcode}`,
          name: (p.product_name_en || p.product_name || '').trim(),
          brand: String(p.brands || '').split(',')[0].trim(),
          ingredients: splitIngredients(p.ingredients_text_en || p.ingredients_text || ''),
          categories: p.categories || '',
          imageUrl: p.image_front_small_url || '',
        };
      } catch {
        return null;
      }
    }),
  );
  const found = results.filter(Boolean);
  // Prefer a record that has ingredients, in database order (beauty first).
  return found.find((r) => r.ingredients.length) || found.find((r) => r.name) || null;
}

/** Split a label's ingredient text on commas that aren't inside parentheses. */
function splitIngredients(text) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of text.replace(/^\s*ingredients?\s*[:：]/i, '')) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    if ((ch === ',' || ch === ';' || ch === '\n') && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.replace(/\s+/g, ' ').replace(/^[\s.*•-]+|[\s.*]+$/g, '').trim()).filter((s) => s.length > 1);
}

// ---------- Gemini ----------

const RULES = `
Rules for every product you return:
- "ingredients": the complete ingredient list (INCI names) in label order, one ingredient per array item, exactly as printed. Include fragrance/parfum, preservatives and colorants.
- Never invent or guess ingredients. Someone with a contact allergy relies on this list. If you can't find a reliable list for this exact product, use [] for ingredients.
- "kind": the product type in singular title case, e.g. "Mascara", "Shampoo", "Laundry detergent".
- "category": choose one from CATEGORIES. Only if none fits, give a short new category name.
- "tags": 2-6 short lowercase traits useful for comparing products, e.g. "waterproof", "black", "fragrance-free", "spf 50".
- "confidence": "high" when the ingredient list comes from the manufacturer, a retailer or a database for this exact product; "medium" if it's for a close variant or region; "low" otherwise.
- "sourceUrl": the web page you got the ingredient list from, if any.`;

function productShape(extra = '') {
  return `{"name": string, "brand": string, "kind": string, "category": string, "barcode": string, "ingredients": string[], "tags": string[], "confidence": "high"|"medium"|"low", "sourceUrl": string${extra}}`;
}

async function gemini(parts, { search, think = 'LOW' }) {
  // GEMINI_ACCESS_TOKEN lets local tests use a gcloud token; in the cloud the function's service account is used.
  const token = process.env.GEMINI_ACCESS_TOKEN || (await (await googleAuth.getClient()).getAccessToken()).token;
  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.1,
      ...(think ? { thinkingConfig: { thinkingLevel: think } } : {}),
      ...(search ? {} : { responseMimeType: 'application/json' }),
    },
    ...(search ? { tools: [{ googleSearch: {} }] } : {}),
  };
  const url = `https://aiplatform.googleapis.com/v1/projects/${PROJECT}/locations/global/publishers/google/models/${MODEL}:generateContent`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90000),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${JSON.stringify(d).slice(0, 500)}`);
  const cand = d.candidates?.[0];
  const text = (cand?.content?.parts || []).map((p) => p.text || '').join('');
  const sources = (cand?.groundingMetadata?.groundingChunks || []).map((c) => c.web?.uri).filter(Boolean);
  return { json: parseJson(text), sources };
}

function parseJson(text) {
  const cleaned = text.replace(/```(?:json)?/g, '').trim();
  const start = cleaned.search(/[[{]/);
  if (start < 0) return null;
  const open = cleaned[start];
  const end = cleaned.lastIndexOf(open === '{' ? '}' : ']');
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function clean(p, fallback = {}) {
  if (!p || typeof p !== 'object') return null;
  const s = (v) => (typeof v === 'string' ? v.trim() : '');
  const arr = (v) => (Array.isArray(v) ? v.map((x) => s(String(x))).filter(Boolean) : []);
  const out = {
    name: s(p.name) || fallback.name || '',
    brand: s(p.brand) || fallback.brand || '',
    kind: s(p.kind),
    category: s(p.category),
    barcode: s(p.barcode).replace(/\D/g, '') || fallback.barcode || '',
    ingredients: arr(p.ingredients).flatMap((i) => (i.includes(',') ? splitIngredients(i) : [i])),
    tags: arr(p.tags).map((t) => t.toLowerCase()).slice(0, 8),
    confidence: ['high', 'medium', 'low'].includes(p.confidence) ? p.confidence : 'low',
    source: fallback.source || 'Google AI search',
    sourceUrl: s(p.sourceUrl) || fallback.sourceUrl || '',
    imageUrl: fallback.imageUrl || '',
  };
  return out.name ? out : null;
}

const cats = (categories) => `CATEGORIES: ${JSON.stringify(categories)}`;

// ---------- Modes ----------

async function byBarcode(barcode, categories) {
  if (barcode.length < 6) throw new HttpError(400, 'That barcode is too short.');
  const db = await openFacts(barcode);

  if (db?.ingredients.length) {
    // The database has the ingredients, often scanned from the package. Ask Gemini to tidy the
    // list and classify the product; no web search needed.
    const { json } = await gemini(
      [{ text: `Here is a product from a community database. ${cats(categories)}
Product: ${JSON.stringify({ name: db.name, brand: db.brand, categories: db.categories })}
Ingredient text (may contain scanning errors): ${JSON.stringify(db.ingredients.join(', '))}
Clean the ingredient list: split ingredients that were run together, drop text that isn't an ingredient (addresses, sizes, websites, marketing), and fix obvious scanning typos. Don't add or remove real ingredients.
Reply with JSON {"name": string (clean product name), "kind": string, "category": string, "tags": string[], "ingredients": string[]}.${RULES}` }],
      { search: false },
    );
    const ingredients = Array.isArray(json?.ingredients) && json.ingredients.length >= db.ingredients.length * 0.6 ? json.ingredients : db.ingredients;
    const p = clean({ ...json, ingredients, confidence: 'high', barcode, sourceUrl: db.sourceUrl }, { ...db, barcode });
    return p ? [p] : [];
  }

  const known = db?.name ? `A product database lists it as "${db.name}"${db.brand ? ` by ${db.brand}` : ''}.` : '';
  const { json, sources } = await gemini(
    [{ text: `Find the cosmetic, personal care or household product with barcode (EAN/UPC) ${barcode}. ${known}
Search the web to identify it and find its full ingredient list. ${cats(categories)}
Reply with only a JSON object ${productShape(', "found": boolean')}. If you can't identify the product, reply {"found": false}.${RULES}` }],
    { search: true },
  );
  if (!json || json.found === false) {
    // Known name but no ingredients: the app asks for a photo of the ingredient list.
    return db?.name && db.source !== 'Open Food Facts'
      ? [clean({ name: db.name, brand: db.brand, barcode, confidence: 'low', sourceUrl: db.sourceUrl }, { ...db, barcode })]
      : [];
  }
  const p = clean({ ...json, barcode }, { name: db?.name, brand: db?.brand, barcode, sourceUrl: sources[0], imageUrl: db?.imageUrl });
  return p ? [p] : [];
}

async function byPhoto(image, mimeType, categories) {
  if (!image) throw new HttpError(400, 'No photo was sent.');
  if (image.length > 8_000_000) throw new HttpError(413, 'The photo is too large.');
  const { json, sources } = await gemini(
    [
      { inlineData: { mimeType, data: image } },
      { text: `This is a photo of a cosmetic, personal care or household product taken in a shop or at home.
1. Identify the exact product (brand, product name, variant). Read any barcode digits that are visible.
2. If the ingredient list is readable in the photo, transcribe it exactly. Otherwise search the web for this product's full ingredient list.
${cats(categories)}
Reply with only a JSON object ${productShape(', "found": boolean, "ingredientsFromPhoto": boolean')}. If you can't tell what the product is, reply {"found": false}.${RULES}` },
    ],
    { search: true },
  );
  if (!json || json.found === false) return [];
  const p = clean(json, { source: json.ingredientsFromPhoto ? 'Read from your photo by Google AI' : 'Google AI search', sourceUrl: sources[0] });
  return p ? [p] : [];
}

async function byText(query, categories) {
  if (query.trim().length < 2) throw new HttpError(400, 'Type a longer search.');
  const { json, sources } = await gemini(
    [{ text: `Someone searched for: "${query}". Find up to 4 real cosmetic, personal care or household products that best match, with their full ingredient lists. Prefer the exact product if the search names one.
${cats(categories)}
Reply with only a JSON array of ${productShape()}. Reply [] if nothing matches.${RULES}` }],
    { search: true },
  );
  return (Array.isArray(json) ? json : []).map((p) => clean(p, { sourceUrl: sources[0] })).filter(Boolean).slice(0, 4);
}

async function alternatives(body, categories) {
  const product = body.product || {};
  const allergens = (Array.isArray(body.allergens) ? body.allergens : []).slice(0, 40);
  const exclude = (Array.isArray(body.exclude) ? body.exclude : []).map(String).slice(0, 60);
  if (!product.name) throw new HttpError(400, 'No product was sent.');
  const avoid = allergens
    .map((a) => [a.name, ...(Array.isArray(a.aliases) ? a.aliases : [])].filter(Boolean).join(' / '))
    .join('; ');
  const { json, sources } = await gemini(
    [{ text: `Someone with a contact allergy can't use "${product.name}" by ${product.brand || 'unknown brand'} (${product.kind || 'product'}).
Find up to 5 widely available alternatives of the same type (${product.kind || 'same kind'}) whose ingredient lists contain NONE of these: ${avoid}.
Check each candidate's actual ingredient list on the web; leave out any product you can't verify. Don't include: ${JSON.stringify(exclude)}.
${cats(categories)}
Reply with only a JSON array of ${productShape()}.${RULES}` }],
    { search: true, think: 'LOW' },
  );
  return (Array.isArray(json) ? json : [])
    .map((p) => clean(p, { sourceUrl: sources[0] }))
    .filter((p) => p && p.ingredients.length)
    .slice(0, 5);
}

export { byBarcode, byPhoto, byText, alternatives, splitIngredients };
