import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import type { FirestoreError } from 'firebase/firestore';
import { auth } from './firebase';
import * as store from './store';
import { evaluate } from '../lib/allergens';
import type { Allergen, Category, Product, Verdict } from '../types';

export type Status = 'loading' | 'signed-out' | 'unverified' | 'ready' | 'denied' | 'error';

export interface AuthActions {
  signIn: (email: string, password: string) => Promise<void>;
  createAccount: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  /** Re-checks the account after the person taps the link in the verification email. */
  checkVerified: () => Promise<boolean>;
  signOut: () => Promise<void>;
}

export interface StoreValue extends AuthActions {
  status: Status;
  error: string | null;
  user: User | null;
  products: Product[];
  categories: Category[];
  allergens: Allergen[];
  verdictOf: (p: Product) => Verdict;
  categoryName: (id: string) => string;
  saveProduct: (p: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  saveCategories: (c: Category[]) => Promise<void>;
  saveAllergens: (a: Allergen[]) => Promise<void>;
  importCatalog: (p: Product[], c: Category[]) => Promise<void>;
}

export const Ctx = createContext<StoreValue | null>(null);

/** Turns Firebase Auth error codes into sentences that say what to do. */
export function authMessage(e: unknown): string {
  const code = (e as { code?: string }).code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'That email address isn’t valid.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'The email or password is wrong. Check both, or reset your password.';
    case 'auth/email-already-in-use':
      return 'There’s already an account with this email. Sign in instead.';
    case 'auth/weak-password':
      return 'Use a password of at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes, then try again.';
    case 'auth/network-request-failed':
      return 'No internet connection. Connect and try again.';
    default:
      return (e as Error).message ?? 'Something went wrong.';
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  // Bumped after the email is verified so Firestore resubscribes with a fresh token.
  const [verifiedAt, setVerifiedAt] = useState(0);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  const verified = !!user?.emailVerified;
  useEffect(() => {
    if (!user || !verified) return;
    setDenied(false);
    setError(null);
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
  }, [user, verified, verifiedAt]);

  const verdicts = useMemo(() => {
    const m = new Map<string, Verdict>();
    for (const p of products ?? []) m.set(p.id, evaluate(p, allergens));
    return m;
  }, [products, allergens]);

  const verdictOf = useCallback((p: Product) => verdicts.get(p.id) ?? evaluate(p, allergens), [verdicts, allergens]);

  const categoryName = useCallback(
    (id: string) => categories.find((c) => c.id === id)?.name ?? 'No category',
    [categories],
  );

  const auth_: AuthActions = {
    signIn: async (email, password) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    },
    createAccount: async (email, password) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await sendEmailVerification(cred.user, { url: location.origin });
    },
    resetPassword: (email) => sendPasswordResetEmail(auth, email.trim()),
    resendVerification: async () => {
      if (auth.currentUser) await sendEmailVerification(auth.currentUser, { url: location.origin });
    },
    checkVerified: async () => {
      const u = auth.currentUser;
      if (!u) return false;
      await u.reload();
      if (!u.emailVerified) return false;
      await u.getIdToken(true); // the rules read email_verified from the token
      setUser(u);
      setVerifiedAt(Date.now());
      return true;
    },
    signOut: () => fbSignOut(auth),
  };

  const uid = user?.uid;
  let status: Status;
  if (user === undefined) status = 'loading';
  else if (user === null) status = 'signed-out';
  else if (!user.emailVerified) status = 'unverified';
  else if (denied) status = 'denied';
  else if (products === null) status = error ? 'error' : 'loading';
  else status = 'ready';

  const value: StoreValue = {
    ...auth_,
    status,
    error,
    user: user ?? null,
    products: products ?? [],
    categories,
    allergens,
    verdictOf,
    categoryName,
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
