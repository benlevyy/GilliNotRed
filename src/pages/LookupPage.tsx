import { useEffect, useRef, useState } from 'react';
import { useStore } from '../data/StoreContext';
import { getPendingLookup, prepareDrafts, resetPendingRun, runPendingLookup, setPendingLookup, type Draft } from '../lib/lookup';
import { photoToJpeg } from '../lib/image';
import { back, go, replace } from '../lib/router';
import { ProductRow } from '../components/ProductRow';
import { BackIcon, CameraIcon } from '../components/Icons';
import type { Product } from '../types';

type State =
  | { kind: 'searching' }
  | { kind: 'found'; products: Product[] }
  | { kind: 'no-ingredients'; draft: Draft }
  | { kind: 'not-found' }
  | { kind: 'error'; message: string };

export function LookupPage() {
  const store = useStore();
  const req = getPendingLookup();
  const [state, setState] = useState<State>({ kind: 'searching' });
  const [attempt, setAttempt] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  // Read the latest products when results arrive, without restarting the search.
  const latest = useRef(store);
  latest.current = store;

  useEffect(() => {
    if (!req) {
      replace('/');
      return;
    }
    let active = true;
    setState({ kind: 'searching' });
    runPendingLookup(store.categories)
      ?.then(async (drafts) => {
        if (!active) return;
        if (req.mode === 'photo' && req.barcode) drafts = drafts.map((d) => ({ ...d, barcode: d.barcode || req.barcode! }));
        const usable = drafts.filter((d) => d.ingredients.length > 0);
        if (usable.length === 0) {
          setState(drafts[0] ? { kind: 'no-ingredients', draft: drafts[0] } : { kind: 'not-found' });
          return;
        }
        const { products, categories, categoriesChanged } = prepareDrafts(usable, latest.current.products, latest.current.categories);
        // Firestore applies writes locally first, so the products show up right away.
        latest.current.importCatalog(products, categoriesChanged ? categories : latest.current.categories).catch((e) => alert(`Couldn't save: ${e.message}`));
        if (products.length === 1) replace(`/product/${products[0].id}`);
        else if (active) setState({ kind: 'found', products });
      })
      .catch((e: Error) => active && setState({ kind: 'error', message: e.message }));
    return () => {
      active = false;
    };
  }, [req, attempt]);

  async function onPhoto(file: File) {
    const { base64, preview } = await photoToJpeg(file);
    const barcode = req?.mode === 'barcode' ? req.barcode : req?.mode === 'photo' ? req.barcode : undefined;
    setPendingLookup({ mode: 'photo', image: base64, mimeType: 'image/jpeg', preview, barcode });
    setAttempt((n) => n + 1);
  }

  function saveWithoutIngredients(d: Draft) {
    const { products, categories, categoriesChanged } = prepareDrafts([d], store.products, store.categories);
    store.importCatalog(products, categoriesChanged ? categories : store.categories).catch((e) => alert(`Couldn't save: ${e.message}`));
    replace(`/product/${products[0].id}`);
  }

  if (!req) return null;

  const what =
    req.mode === 'barcode' ? `Barcode ${req.barcode}` : req.mode === 'text' ? `“${req.query}”` : req.mode === 'photo' ? 'Your photo' : '';

  const photoButton = (label: string) => (
    <button type="button" className="btn btn-block" onClick={() => fileRef.current?.click()}>
      <CameraIcon /> {label}
    </button>
  );

  return (
    <>
      <header className="bar">
        <button type="button" className="text-btn on-brand" onClick={() => back()}>
          <BackIcon /> Back
        </button>
      </header>

      <main className="page lookup">
        {req.mode === 'photo' && <img className="lookup-photo" src={req.preview} alt="" />}

        {state.kind === 'searching' && (
          <section className="lookup-status" aria-live="polite">
            <div className="progress" aria-hidden="true" />
            <h1>{req.mode === 'photo' ? 'Reading your photo' : 'Searching online'}</h1>
            <p>
              {what}. Checking product databases, then Google AI search for the ingredient list. This usually takes 5 to 20 seconds.
            </p>
          </section>
        )}

        {state.kind === 'found' && (
          <section>
            <h1 className="lookup-title">Found {state.products.length} products</h1>
            <p className="muted">Saved to your products. Tap one to see if it’s safe for you.</p>
            <ul className="rows">
              {state.products.map((p) => (
                <ProductRow key={p.id} product={p} verdict={store.verdictOf(p)} note={p.kind} onOpen={() => go(`/product/${p.id}`)} />
              ))}
            </ul>
          </section>
        )}

        {state.kind === 'no-ingredients' && (
          <section className="lookup-status">
            <h1>No ingredient list online</h1>
            <p>
              Found <strong>{[state.draft.brand, state.draft.name].filter(Boolean).join(' ')}</strong>, but not its ingredients. Take a photo of the ingredient list on the package and it will be read for you.
            </p>
            {photoButton('Photograph the ingredient list')}
            <button type="button" className="btn btn-quiet btn-block" onClick={() => saveWithoutIngredients(state.draft)}>
              Save without ingredients
            </button>
          </section>
        )}

        {state.kind === 'not-found' && (
          <section className="lookup-status">
            <h1>Not found online</h1>
            <p>
              {req.mode === 'photo'
                ? 'The product in the photo couldn’t be identified. Try a sharper photo of the front, or of the ingredient list.'
                : `${what} isn’t in the product databases, and Google AI search couldn’t identify it. A photo of the package usually works.`}
            </p>
            {photoButton(req.mode === 'photo' ? 'Take another photo' : 'Take a photo of the product')}
            <button
              type="button"
              className="btn btn-quiet btn-block"
              onClick={() => go(req.mode === 'barcode' ? `/new?barcode=${encodeURIComponent(req.barcode)}` : '/new')}
            >
              Add it yourself
            </button>
          </section>
        )}

        {state.kind === 'error' && (
          <section className="lookup-status">
            <h1>The search didn’t finish</h1>
            <p className="form-error">{state.message}</p>
            <button
              type="button"
              className="btn btn-block"
              onClick={() => {
                resetPendingRun();
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
          </section>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void onPhoto(f);
          }}
        />
      </main>
    </>
  );
}
