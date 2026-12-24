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
