import type { Product, Verdict } from '../types';
import { norm } from './text';

export interface Alternative {
  product: Product;
  reason: string;
}

/**
 * Products are associated by kind, ranked by shared tags. Other products in the
 * same category are only offered when no product of the same kind is safe.
 * Only products that pass the allergen check are suggested.
 */
export function findAlternatives(
  product: Product,
  all: Product[],
  verdictOf: (p: Product) => Verdict,
  limit = 6,
): Alternative[] {
  const kind = norm(product.kind);
  const tags = new Set(product.tags.map(norm));

  const scored = all
    .filter((p) => p.id !== product.id && verdictOf(p).status === 'safe')
    .map((p) => {
      const sameKind = kind !== '' && norm(p.kind) === kind;
      const sameCategory = p.categoryId === product.categoryId;
      const shared = p.tags.filter((t) => tags.has(norm(t)));
      const score = (sameKind ? 100 : 0) + (sameCategory ? 20 : 0) + shared.length * 5;
      let reason = sameKind ? `Also a ${p.kind.toLowerCase()}` : 'Same category';
      if (shared.length) reason += `, ${shared.slice(0, 3).join(', ')}`;
      return { product: p, reason, score, sameKind, related: sameKind || sameCategory };
    })
    .filter((a) => a.related);
  const anySameKind = scored.some((a) => a.sameKind);
  return scored
    .filter((a) => a.sameKind || !anySameKind)
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
    .slice(0, limit)
    .map(({ product, reason }) => ({ product, reason }));
}
