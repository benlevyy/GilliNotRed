export interface Allergen {
  id: string;
  name: string;
  /** Other names the chemical appears under on labels, e.g. "MIT" or "parfum". */
  aliases: string[];
}

export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  categoryId: string;
  /** Product type, e.g. "Mascara". Products of the same kind are the closest alternatives. */
  kind: string;
  barcode: string;
  ingredients: string[];
  /** Free-form traits ("waterproof", "black") used to rank similar products. */
  tags: string[];
  /** Where the ingredient list came from, e.g. "Open Beauty Facts" or "Google AI search". Empty when typed in. */
  source?: string;
  sourceUrl?: string;
  /** How sure the lookup was that the ingredients belong to this exact product. */
  confidence?: 'high' | 'medium' | 'low';
  imageUrl?: string;
  /** When safe alternatives were last searched for online. */
  altSearchedAt?: number;
  updatedAt?: number;
}

export type VerdictStatus = 'safe' | 'unsafe' | 'unknown' | 'unchecked';

export interface Verdict {
  status: VerdictStatus;
  /** Allergens found in the product, with the ingredient text that matched each one. */
  matches: { allergen: Allergen; ingredients: string[] }[];
  /** Indexes into product.ingredients that matched an allergen. */
  flagged: Set<number>;
}
