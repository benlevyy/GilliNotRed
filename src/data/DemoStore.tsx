import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { Ctx, type StoreValue } from './StoreContext';
import { commonAllergens, sampleCategories, sampleProducts } from './samples';
import { evaluate } from '../lib/allergens';
import type { Allergen, Category, Product, Verdict } from '../types';

/** In-memory store for local UI work: open the dev server with ?demo. Nothing is saved. */
export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(sampleProducts);
  const [categories, setCategories] = useState<Category[]>(sampleCategories);
  const [allergens, setAllergens] = useState<Allergen[]>(
    commonAllergens.slice(0, 2).map((a, i) => ({ ...a, id: `demo-${i}` })),
  );

  const verdicts = useMemo(() => new Map(products.map((p) => [p.id, evaluate(p, allergens)])), [products, allergens]);
  const verdictOf = useCallback((p: Product): Verdict => verdicts.get(p.id) ?? evaluate(p, allergens), [verdicts, allergens]);

  const value: StoreValue = {
    status: 'ready',
    error: null,
    user: { email: 'demo@example.com' } as User,
    products,
    categories,
    allergens,
    verdictOf,
    categoryName: (id) => categories.find((c) => c.id === id)?.name ?? 'No category',
    signIn: async () => {},
    createAccount: async () => {},
    resetPassword: async () => {},
    resendVerification: async () => {},
    checkVerified: async () => true,
    signOut: async () => {},
    saveProduct: async (p) => setProducts((list) => [...list.filter((x) => x.id !== p.id), p]),
    deleteProduct: async (id) => setProducts((list) => list.filter((x) => x.id !== id)),
    saveCategories: async (c) => setCategories(c),
    saveAllergens: async (a) => setAllergens(a),
    importCatalog: async () => {},
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
