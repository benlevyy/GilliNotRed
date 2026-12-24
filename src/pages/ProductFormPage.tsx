import { useMemo, useState, type FormEvent } from 'react';
import { useStore } from '../data/StoreContext';
import { evaluate } from '../lib/allergens';
import { newId } from '../lib/id';
import { back, go } from '../lib/router';
import { splitIngredients, splitList } from '../lib/text';
import { BackIcon } from '../components/Icons';
import type { Product } from '../types';

interface Props {
  id?: string;
  barcode?: string;
}

export function ProductFormPage({ id, barcode }: Props) {
  const { products, categories, allergens, saveProduct, deleteProduct } = useStore();
  const existing = id ? products.find((p) => p.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [brand, setBrand] = useState(existing?.brand ?? '');
  const [categoryId, setCategoryId] = useState(existing?.categoryId ?? categories[0]?.id ?? '');
  const [kind, setKind] = useState(existing?.kind ?? '');
  const [code, setCode] = useState(existing?.barcode ?? barcode ?? '');
  const [ingredients, setIngredients] = useState(existing?.ingredients.join(', ') ?? '');
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const kinds = useMemo(() => [...new Set(products.map((p) => p.kind).filter(Boolean))].sort(), [products]);
  const brands = useMemo(() => [...new Set(products.map((p) => p.brand).filter(Boolean))].sort(), [products]);

  const draft: Product = {
    id: existing?.id ?? '',
    name: name.trim(),
    brand: brand.trim(),
    categoryId,
    kind: kind.trim(),
    barcode: code.trim(),
    ingredients: splitIngredients(ingredients),
    tags: splitList(tags),
  };
  const preview = evaluate(draft, allergens);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!draft.name) return setError('Give the product a name.');
    if (!draft.categoryId) return setError('Pick a category. You can add categories in Settings.');
    const dupe = draft.barcode && products.find((p) => p.barcode === draft.barcode && p.id !== existing?.id);
    if (dupe) return setError(`Barcode ${draft.barcode} already belongs to ${dupe.name}.`);
    const product = { ...draft, id: existing?.id ?? newId() };
    setSaving(true);
    // Firestore applies the write locally right away, so don't wait for the server when offline.
    saveProduct(product).catch((err) => alert(`Couldn't save to the cloud: ${err.message}`));
    go(`/product/${product.id}`);
  }

  async function onDelete() {
    if (!existing || !confirm(`Delete ${existing.name}? This removes it for everyone using the database.`)) return;
    deleteProduct(existing.id).catch((err) => alert(`Couldn't delete: ${err.message}`));
    go('/');
  }

  if (id && !existing) {
    return (
      <main className="page">
        <div className="empty">
          <h2>This product isn't in the database</h2>
          <button type="button" className="btn" onClick={() => go('/')}>Back to products</button>
        </div>
      </main>
    );
  }

  return (
    <>
      <header className="bar">
        <button type="button" className="text-btn on-brand" onClick={() => back()}>
          <BackIcon /> Cancel
        </button>
        <span className="bar-title">{existing ? 'Edit product' : 'New product'}</span>
        <span className="bar-spacer" />
      </header>

      <main className="page">
        {barcode && !existing && (
          <p className="notice static">
            <strong>Barcode {barcode} isn't in your products yet</strong>
            <span>It couldn’t be found online. Type in the details from the package.</span>
          </p>
        )}

        <form className="form" onSubmit={onSubmit}>
          <label className="field">
            <span>Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Volume Rise Mascara" autoComplete="off" />
          </label>
          <label className="field">
            <span>Brand</span>
            <input value={brand} onChange={(e) => setBrand(e.target.value)} list="brands" autoComplete="off" />
            <datalist id="brands">{brands.map((b) => <option key={b} value={b} />)}</datalist>
          </label>
          <div className="field-row">
            <label className="field">
              <span>Category</span>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.length === 0 && <option value="">No categories yet</option>}
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Type</span>
              <input value={kind} onChange={(e) => setKind(e.target.value)} list="kinds" placeholder="Mascara" autoComplete="off" />
              <datalist id="kinds">{kinds.map((k) => <option key={k} value={k} />)}</datalist>
            </label>
          </div>
          <p className="hint">Products of the same type are suggested as alternatives to each other.</p>

          <label className="field">
            <span>Barcode</span>
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="off" />
          </label>

          <label className="field">
            <span>Ingredients</span>
            <textarea value={ingredients} onChange={(e) => setIngredients(e.target.value)} rows={6} placeholder="Aqua, Glycerin, Parfum, …" />
          </label>
          {draft.ingredients.length > 0 && (
            <p className={`preview preview-${preview.status}`}>
              {preview.status === 'unsafe'
                ? `Contains ${preview.matches.map((m) => m.allergen.name).join(', ')}`
                : preview.status === 'safe'
                  ? `${draft.ingredients.length} ingredients, none on your list`
                  : `${draft.ingredients.length} ingredients`}
            </p>
          )}

          <label className="field">
            <span>Traits</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="waterproof, black, fragrance-free" autoComplete="off" />
          </label>
          <p className="hint">Separate with commas. Shared traits rank alternatives higher.</p>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" className="btn btn-block" disabled={saving}>
            {existing ? 'Save changes' : 'Add product'}
          </button>
          {existing && (
            <button type="button" className="btn btn-danger btn-block" onClick={onDelete}>
              Delete product
            </button>
          )}
        </form>
      </main>
    </>
  );
}
