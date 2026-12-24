/** "PARFUM (FRAGRANCE)" -> "Parfum (Fragrance)". Leaves mixed-case text and CI codes alone. */
export function pretty(ingredient: string): string {
  if (ingredient !== ingredient.toUpperCase()) return ingredient;
  return ingredient.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (_, p, c) => p + c.toUpperCase()).replace(/\bCi\b/g, 'CI');
}
