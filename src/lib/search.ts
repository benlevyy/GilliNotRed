import type { Category, Product } from '../types';
import { norm } from './text';

/** Every word in the query must appear in the product's name, brand, kind, category, tags, barcode or ingredients. */
export function searchProducts(query: string, products: Product[], categories: Category[]): Product[] {
  const words = norm(query).split(' ').filter(Boolean);
  if (words.length === 0) return products;
  const catName = new Map(categories.map((c) => [c.id, c.name]));

  return products
    .map((p) => {
      const title = norm(`${p.name} ${p.brand} ${p.kind}`);
      const rest = norm(`${catName.get(p.categoryId) ?? ''} ${p.tags.join(' ')} ${p.barcode} ${p.ingredients.join(' ')}`);
      let score = 0;
      for (const w of words) {
        if (title.includes(w)) score += 2;
        else if (rest.includes(w)) score += 1;
        else return null;
      }
      return { p, score };
    })
    .filter((x): x is { p: Product; score: number } => x !== null)
    .sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name))
    .map((x) => x.p);
}

/** Rank products against text read off a photo of the packaging. */
export function matchPhotoText(text: string, products: Product[]): Product[] {
  const seen = new Set(norm(text).split(' ').filter((w) => w.length >= 3));
  if (seen.size === 0) return [];
  return products
    .map((p) => {
      let score = 0;
      for (const w of norm(p.brand).split(' ')) if (w.length >= 3 && seen.has(w)) score += 2;
      for (const w of norm(`${p.name} ${p.kind}`).split(' ')) if (w.length >= 3 && seen.has(w)) score += 1;
      return { p, score };
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.p);
}
