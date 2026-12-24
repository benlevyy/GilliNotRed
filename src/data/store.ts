import { collection, deleteDoc, doc, onSnapshot, setDoc, writeBatch, type FirestoreError } from 'firebase/firestore';
import { db } from './firebase';
import type { Allergen, Category, Product } from '../types';

/*
 * Firestore layout
 *   products/{id}      one document per product (shared catalog)
 *   catalog/settings   { categories: Category[] }
 *   users/{uid}        { allergens: Allergen[] }   (each person's own allergy list)
 */

const productsCol = collection(db, 'products');
const catalogDoc = doc(db, 'catalog', 'settings');
const userDoc = (uid: string) => doc(db, 'users', uid);

type OnError = (e: FirestoreError) => void;

export function watchProducts(cb: (p: Product[]) => void, onError: OnError) {
  return onSnapshot(
    productsCol,
    (snap) => cb(snap.docs.map((d) => fromDoc(d.id, d.data()))),
    onError,
  );
}

export function watchCategories(cb: (c: Category[]) => void, onError: OnError) {
  return onSnapshot(catalogDoc, (snap) => cb((snap.data()?.categories as Category[]) ?? []), onError);
}

export function watchAllergens(uid: string, cb: (a: Allergen[]) => void, onError: OnError) {
  return onSnapshot(userDoc(uid), (snap) => cb((snap.data()?.allergens as Allergen[]) ?? []), onError);
}

export function saveProduct(p: Product) {
  return setDoc(doc(productsCol, p.id), toDoc(p));
}

export function deleteProduct(id: string) {
  return deleteDoc(doc(productsCol, id));
}

export function saveCategories(categories: Category[]) {
  return setDoc(catalogDoc, { categories }, { merge: true });
}

export function saveAllergens(uid: string, allergens: Allergen[]) {
  return setDoc(userDoc(uid), { allergens }, { merge: true });
}

export async function importCatalog(products: Product[], categories: Category[]) {
  const batch = writeBatch(db);
  batch.set(catalogDoc, { categories }, { merge: true });
  for (const p of products) batch.set(doc(productsCol, p.id), toDoc(p));
  await batch.commit();
}

function toDoc(p: Product) {
  const { id: _id, ...rest } = p;
  return { ...rest, updatedAt: Date.now() };
}

function fromDoc(id: string, d: Record<string, unknown>): Product {
  return {
    id,
    name: String(d.name ?? ''),
    brand: String(d.brand ?? ''),
    categoryId: String(d.categoryId ?? ''),
    kind: String(d.kind ?? ''),
    barcode: String(d.barcode ?? ''),
    ingredients: Array.isArray(d.ingredients) ? d.ingredients.map(String) : [],
    tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
    updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : undefined,
  };
}
