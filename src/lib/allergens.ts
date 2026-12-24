import type { Allergen, Product, Verdict } from '../types';
import { norm } from './text';

function termsFor(a: Allergen): string[] {
  return [a.name, ...a.aliases].map(norm).filter((t) => t.length >= 2);
}

/**
 * An ingredient matches a term when the term appears as whole words
 * ("parfum" in "parfum fragrance"), or, for terms of 5+ letters, anywhere in
 * the ingredient, so "paraben" catches "methylparaben" and "propylparaben".
 */
function ingredientMatches(ingredient: string, term: string): boolean {
  if (` ${ingredient} `.includes(` ${term} `)) return true;
  return term.length >= 5 && ingredient.includes(term);
}

export function evaluate(product: Product, allergens: Allergen[]): Verdict {
  const flagged = new Set<number>();
  if (allergens.length === 0) return { status: 'unchecked', matches: [], flagged };
  if (product.ingredients.length === 0) return { status: 'unknown', matches: [], flagged };

  const normalized = product.ingredients.map(norm);
  const matches: Verdict['matches'] = [];
  for (const allergen of allergens) {
    const terms = termsFor(allergen);
    const hits: string[] = [];
    normalized.forEach((ing, i) => {
      if (terms.some((t) => ingredientMatches(ing, t))) {
        flagged.add(i);
        hits.push(product.ingredients[i]);
      }
    });
    if (hits.length) matches.push({ allergen, ingredients: hits });
  }
  return { status: matches.length ? 'unsafe' : 'safe', matches, flagged };
}
