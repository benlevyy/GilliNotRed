import type { Product, Verdict, VerdictStatus } from '../types';

export type SortOrder = 'az' | 'za' | 'unsafe-first' | 'safe-first';

export const sortLabels: Record<SortOrder, string> = {
  az: 'A to Z',
  za: 'Z to A',
  'unsafe-first': 'Not safe first',
  'safe-first': 'Safe first',
};

// Products we can't judge yet sit between safe and not safe.
const rank: Record<VerdictStatus, number> = { unsafe: 0, unknown: 1, unchecked: 1, safe: 2 };

export function sortProducts(list: Product[], order: SortOrder, verdictOf: (p: Product) => Verdict): Product[] {
  const byName = (a: Product, b: Product) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.brand.localeCompare(b.brand);
  const sorted = [...list];
  switch (order) {
    case 'az':
      return sorted.sort(byName);
    case 'za':
      return sorted.sort((a, b) => byName(b, a));
    case 'unsafe-first':
      return sorted.sort((a, b) => rank[verdictOf(a).status] - rank[verdictOf(b).status] || byName(a, b));
    case 'safe-first':
      return sorted.sort((a, b) => rank[verdictOf(b).status] - rank[verdictOf(a).status] || byName(a, b));
  }
}
