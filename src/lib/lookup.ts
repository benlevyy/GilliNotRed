import { auth } from '../data/firebase';
import type { Allergen, Category, Product } from '../types';
import { newId } from './id';
import { norm } from './text';

/** Cloud Function in the gillinotred project (functions/index.js). */
const LOOKUP_URL = 'https://us-central1-gillinotred.cloudfunctions.net/lookup';

/** A product as found online, before it's saved. */
export interface Draft {
  name: string;
  brand: string;
  kind: string;
  category: string;
  barcode: string;
  ingredients: string[];
  tags: string[];
  confidence: 'high' | 'medium' | 'low';
  source: string;
  sourceUrl: string;
  imageUrl: string;
}

export type LookupRequest =
  | { mode: 'barcode'; barcode: string }
  | { mode: 'photo'; image: string; mimeType: string; preview: string; barcode?: string }
  | { mode: 'text'; query: string }
  | { mode: 'alternatives'; product: { name: string; brand: string; kind: string }; allergens: Pick<Allergen, 'name' | 'aliases'>[]; exclude: string[] };

export async function lookup(req: LookupRequest, categories: Category[]): Promise<Draft[]> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in to search online.');
  const token = await user.getIdToken();
  const { preview: _preview, ...body } = req as LookupRequest & { preview?: string };
  let res: Response;
  try {
    res = await fetch(LOOKUP_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, categories: categories.map((c) => c.name) }),
    });
  } catch {
    throw new Error('No internet connection. Connect and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `The search failed (${res.status}). Try again.`);
  return Array.isArray(data.products) ? data.products : [];
}

const key = (brand: string, name: string) => norm(`${brand} ${name}`);

/**
 * Turns drafts into products ready to save: reuses existing products with the same barcode
 * or brand and name, and adds any new categories the lookup suggested.
 */
export function prepareDrafts(drafts: Draft[], products: Product[], categories: Category[]) {
  const cats = [...categories];
  const categoryId = (name: string) => {
    if (!name) return cats[0]?.id ?? '';
    const found = cats.find((c) => norm(c.name) === norm(name));
    if (found) return found.id;
    const created = { id: newId(), name };
    cats.push(created);
    return created.id;
  };

  const out: Product[] = [];
  for (const d of drafts) {
    const existing =
      (d.barcode && products.find((p) => p.barcode === d.barcode)) ||
      products.find((p) => key(p.brand, p.name) === key(d.brand, d.name));
    const looked: Omit<Product, 'id'> = {
      name: d.name,
      brand: d.brand,
      categoryId: categoryId(d.category),
      kind: d.kind,
      barcode: d.barcode,
      ingredients: d.ingredients,
      tags: d.tags,
      source: d.source,
      sourceUrl: d.sourceUrl || undefined,
      confidence: d.confidence,
      imageUrl: d.imageUrl || undefined,
    };
    if (!existing) {
      out.push({ id: newId(), ...looked });
    } else if (existing.ingredients.length === 0 && d.ingredients.length > 0) {
      // Fill in what we were missing, keeping anything the person set themselves.
      out.push({
        ...existing,
        ingredients: d.ingredients,
        source: d.source,
        sourceUrl: d.sourceUrl || undefined,
        confidence: d.confidence,
        barcode: existing.barcode || d.barcode,
        kind: existing.kind || d.kind,
        tags: existing.tags.length ? existing.tags : d.tags,
        imageUrl: existing.imageUrl || d.imageUrl || undefined,
      });
    } else {
      out.push(existing);
    }
  }
  return { products: out, categories: cats, categoriesChanged: cats.length !== categories.length };
}

// The lookup page reads the request it should run from here, so a photo doesn't go in the URL.
let pending: (LookupRequest & { run?: Promise<Draft[]> }) | null = null;

export function setPendingLookup(req: LookupRequest) {
  pending = req;
}

export function getPendingLookup() {
  return pending;
}

/** Runs the pending request once, even if React mounts the page twice. */
export function runPendingLookup(categories: Category[]): Promise<Draft[]> | null {
  if (!pending) return null;
  pending.run ??= lookup(pending, categories);
  return pending.run;
}

export function resetPendingRun() {
  if (pending) pending.run = undefined;
}
