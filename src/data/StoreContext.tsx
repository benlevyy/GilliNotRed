import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import type { FirestoreError } from 'firebase/firestore';
import { auth } from './firebase';
import * as store from './store';
import { evaluate } from '../lib/allergens';
import type { Allergen, Category, Product, Verdict } from '../types';

export type Status = 'loading' | 'signed-out' | 'ready' | 'denied' | 'error';

export interface StoreValue {
  status: Status;
  error: string | null;
  user: User | null;
  products: Product[];
  categories: Category[];
  allergens: Allergen[];
  verdictOf: (p: Product) => Verdict;
  categoryName: (id: string) => string;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  saveProduct: (p: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  saveCategories: (c: Category[]) => Promise<void>;
  saveAllergens: (a: Allergen[]) => Promise<void>;
  importCatalog: (p: Product[], c: Category[]) => Promise<void>;
}

export const Ctx = createContext<StoreValue | null>(null);

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    getRedirectResult(auth).catch((e) => setError(e.message));
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!user) return;
    setDenied(false);
    const onError = (e: FirestoreError) => {
      if (e.code === 'permission-denied') setDenied(true);
      else setError(e.message);
    };
    const unsubs = [
      store.watchProducts(setProducts, onError),
      store.watchCategories(setCategories, onError),
      store.watchAllergens(user.uid, setAllergens, onError),
    ];
    return () => {
      unsubs.forEach((u) => u());
      setProducts(null);
    };
  }, [user]);

  const verdicts = useMemo(() => {
    const m = new Map<string, Verdict>();
    for (const p of products ?? []) m.set(p.id, evaluate(p, allergens));
    return m;
  }, [products, allergens]);

  const verdictOf = useCallback(
    (p: Product) => verdicts.get(p.id) ?? evaluate(p, allergens),
    [verdicts, allergens],
  );

  const categoryName = useCallback(
    (id: string) => categories.find((c) => c.id === id)?.name ?? 'No category',
    [categories],
  );

  const signIn = useCallback(async () => {
    setError(null);
    const provider = new GoogleAuthProvider();
    try {
      // Popups don't come back to an iPhone home-screen app, so use a full-page redirect there.
      if (isStandalone()) await signInWithRedirect(auth, provider);
      else await signInWithPopup(auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-blocked') await signInWithRedirect(auth, provider);
      else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request')
        setError((e as Error).message);
    }
  }, []);

  const uid = user?.uid;
  const value: StoreValue = {
    status:
      user === undefined
        ? 'loading'
        : user === null
          ? 'signed-out'
          : denied
            ? 'denied'
            : products === null
              ? error
                ? 'error'
                : 'loading'
              : 'ready',
    error,
    user: user ?? null,
    products: products ?? [],
    categories,
    allergens,
    verdictOf,
    categoryName,
    signIn,
    signOut: () => fbSignOut(auth),
    saveProduct: store.saveProduct,
    deleteProduct: store.deleteProduct,
    saveCategories: store.saveCategories,
    saveAllergens: (a) => (uid ? store.saveAllergens(uid, a) : Promise.resolve()),
    importCatalog: store.importCatalog,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}
