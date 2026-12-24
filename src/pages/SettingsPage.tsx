import { useState, type FormEvent } from 'react';
import { useStore } from '../data/StoreContext';
import { commonAllergens, sampleCategories, sampleProducts } from '../data/samples';
import { newId } from '../lib/id';
import { norm, splitList } from '../lib/text';
import type { Allergen, Category } from '../types';
import { back } from '../lib/router';
import { BackIcon } from '../components/Icons';

function report(e: Error) {
  alert(`Couldn't save to the cloud: ${e.message}`);
}

function AllergenEditor() {
  const { allergens, saveAllergens } = useStore();
  const [name, setName] = useState('');
  const [aliases, setAliases] = useState('');
  const [editing, setEditing] = useState<string | null>(null);

  const has = (n: string) => allergens.some((a) => norm(a.name) === norm(n));
  const save = (list: Allergen[]) => saveAllergens(list).catch(report);

  function onAdd(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || has(name)) return;
    save([...allergens, { id: newId(), name: name.trim(), aliases: splitList(aliases) }]);
    setName('');
    setAliases('');
  }

  const suggestions = commonAllergens.filter((c) => !has(c.name));

  return (
    <section className="section">
      <h2>Your allergens</h2>
      <p className="muted">Every product is checked against these names. Add other names the chemical goes by on labels.</p>

      {allergens.length > 0 && (
        <ul className="editable">
          {allergens.map((a) =>
            editing === a.id ? (
              <li key={a.id}>
                <AllergenEditRow
                  allergen={a}
                  onSave={(next) => {
                    save(allergens.map((x) => (x.id === a.id ? next : x)));
                    setEditing(null);
                  }}
                  onCancel={() => setEditing(null)}
                />
              </li>
            ) : (
              <li key={a.id} className="editable-row">
                <button type="button" className="editable-main" onClick={() => setEditing(a.id)}>
                  <span className="row-name">{a.name}</span>
                  {a.aliases.length > 0 && <span className="row-note">Also {a.aliases.join(', ')}</span>}
                </button>
                <button type="button" className="text-btn danger" onClick={() => save(allergens.filter((x) => x.id !== a.id))} aria-label={`Remove ${a.name}`}>
                  Remove
                </button>
              </li>
            ),
          )}
        </ul>
      )}

      <form className="form inline-form" onSubmit={onAdd}>
        <label className="field">
          <span>Chemical</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="As written on the label" autoComplete="off" />
        </label>
        <label className="field">
          <span>Other names on labels</span>
          <input value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="Separate with commas" autoComplete="off" />
        </label>
        <button type="submit" className="btn" disabled={!name.trim() || has(name)}>
          Add allergen
        </button>
      </form>

      {suggestions.length > 0 && (
        <>
          <h3 className="sub">Common contact allergens</h3>
          <div className="chips wrap">
            {suggestions.map((c) => (
              <button key={c.name} type="button" className="chip add" onClick={() => save([...allergens, { id: newId(), ...c }])}>
                + {c.name}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function AllergenEditRow({ allergen, onSave, onCancel }: { allergen: Allergen; onSave: (a: Allergen) => void; onCancel: () => void }) {
  const [name, setName] = useState(allergen.name);
  const [aliases, setAliases] = useState(allergen.aliases.join(', '));
  return (
    <form
      className="form edit-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSave({ ...allergen, name: name.trim(), aliases: splitList(aliases) });
      }}
    >
      <label className="field">
        <span>Chemical</span>
        <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </label>
      <label className="field">
        <span>Other names on labels</span>
        <input value={aliases} onChange={(e) => setAliases(e.target.value)} />
      </label>
      <div className="form-actions">
        <button type="submit" className="btn">Save</button>
        <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function CategoryEditor() {
  const { categories, products, saveCategories } = useStore();
  const [name, setName] = useState('');
  const save = (list: Category[]) => saveCategories(list).catch(report);
  const used = (id: string) => products.filter((p) => p.categoryId === id).length;

  function onAdd(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || categories.some((c) => norm(c.name) === norm(name))) return;
    save([...categories, { id: newId(), name: name.trim() }]);
    setName('');
  }

  return (
    <section className="section">
      <h2>Categories</h2>
      <p className="muted">Used to group products on the main list. Rename a category by editing its name.</p>
      <ul className="editable">
        {categories.map((c) => {
          const count = used(c.id);
          return (
            <li key={c.id} className="editable-row">
              <input
                className="inline-input"
                defaultValue={c.name}
                aria-label={`Category name for ${c.name}`}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== c.name) save(categories.map((x) => (x.id === c.id ? { ...x, name: v } : x)));
                  else e.target.value = c.name;
                }}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
              <span className="row-note">{count}</span>
              <button
                type="button"
                className="text-btn danger"
                onClick={() => {
                  if (count > 0) alert(`${c.name} has ${count} products. Move them to another category first.`);
                  else save(categories.filter((x) => x.id !== c.id));
                }}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>
      <form className="form inline-form one" onSubmit={onAdd}>
        <label className="field">
          <span>New category</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nail care" autoComplete="off" />
        </label>
        <button type="submit" className="btn" disabled={!name.trim()}>Add category</button>
      </form>
    </section>
  );
}

function DataSection() {
  const { products, categories, importCatalog, user, signOut } = useStore();
  const [busy, setBusy] = useState(false);
  const missing = sampleProducts.filter((s) => !products.some((p) => p.id === s.id));

  async function loadSamples() {
    setBusy(true);
    const cats = [...categories, ...sampleCategories.filter((s) => !categories.some((c) => c.id === s.id))];
    try {
      await importCatalog(missing, cats);
    } catch (e) {
      report(e as Error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section">
      <h2>Data</h2>
      <p className="muted">
        Products are found online when you scan or search, and saved in Firestore so they’re the same on every device. {products.length} products saved.
      </p>
      {missing.length > 0 && (
        <button type="button" className="btn btn-quiet" onClick={loadSamples} disabled={busy}>
          {busy ? 'Loading…' : `Load ${missing.length} sample products (made-up brands)`}
        </button>
      )}
      {user && (
        <div className="account">
          <span>Signed in as {user.email}</span>
          <button type="button" className="text-btn" onClick={() => signOut()}>Sign out</button>
        </div>
      )}
    </section>
  );
}

export function SettingsPage() {
  return (
    <>
      <header className="bar">
        <button type="button" className="text-btn on-brand" onClick={() => back()}>
          <BackIcon /> Back
        </button>
        <span className="bar-title">Settings</span>
        <span className="bar-spacer" />
      </header>
      <main className="page">
        <AllergenEditor />
        <CategoryEditor />
        <DataSection />
      </main>
    </>
  );
}
