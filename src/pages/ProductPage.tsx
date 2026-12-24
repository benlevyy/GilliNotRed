import { useEffect, useState } from 'react';
import { useStore } from '../data/StoreContext';
import { findAlternatives } from '../lib/alternatives';
import { lookup, prepareDrafts, type LookupRequest } from '../lib/lookup';
import { pretty } from '../lib/pretty';
import { back, go } from '../lib/router';
import { norm } from '../lib/text';
import { ProductRow } from '../components/ProductRow';
import { BackIcon, GlobeIcon } from '../components/Icons';
import type { Product, Verdict } from '../types';

// Alternative searches in progress, kept outside React so leaving and reopening a page doesn't start a second one.
const searching = new Set<string>();

function VerdictBand({ verdict, allergenCount }: { verdict: Verdict; allergenCount: number }) {
  const title = {
    safe: 'Safe for you',
    unsafe: 'Not for you',
    unknown: 'Ingredients missing',
    unchecked: 'Not checked yet',
  }[verdict.status];
  const sub = {
    safe: `None of your ${allergenCount} allergens are on the label.`,
    unsafe: verdict.matches.length === 1 ? 'This ingredient is on your allergen list:' : 'These ingredients are on your allergen list:',
    unknown: 'The ingredient list for this product hasn’t been found yet.',
    unchecked: 'Add your allergens in Settings to check products.',
  }[verdict.status];

  return (
    <section className={`verdict verdict-${verdict.status}`} aria-live="polite">
      <h1>{title}</h1>
      <p>{sub}</p>
      {verdict.status === 'unsafe' && (
        <ul className="bad-list">
          {verdict.matches.flatMap((m) =>
            m.ingredients.map((ing) => (
              <li key={m.allergen.id + ing}>
                <strong>{pretty(ing)}</strong>
                {norm(ing) !== norm(m.allergen.name) && <span>is {m.allergen.name}</span>}
              </li>
            )),
          )}
        </ul>
      )}
    </section>
  );
}

function SourceNote({ product }: { product: Product }) {
  if (!product.source || product.ingredients.length === 0) return null;
  const ai = /google ai/i.test(product.source);
  const confidence =
    product.confidence === 'low' ? ' The match is uncertain.' : product.confidence === 'medium' ? ' It may be for a close variant.' : '';
  return (
    <p className="source-note">
      {ai ? `Found by ${product.source}.` : `From ${product.source}.`}
      {confidence}
      {ai && ' Check the package if you’re unsure.'}{' '}
      {product.sourceUrl && (
        <a href={product.sourceUrl} target="_blank" rel="noreferrer">
          View source
        </a>
      )}
    </p>
  );
}

export function ProductPage({ id, onLookup }: { id: string; onLookup: (req: LookupRequest) => void }) {
  const { products, categories, allergens, verdictOf, categoryName, importCatalog, saveProduct } = useStore();
  const product = products.find((p) => p.id === id);
  const [altState, setAltState] = useState<'idle' | 'searching' | 'error'>(() => (searching.has(id) ? 'searching' : 'idle'));
  const [altError, setAltError] = useState('');

  const verdict = product ? verdictOf(product) : null;
  const alternatives = product ? findAlternatives(product, products, verdictOf) : [];
  const sameKind = product ? alternatives.filter((a) => norm(a.product.kind) === norm(product.kind)).length : 0;

  async function searchAlternatives() {
    if (!product || searching.has(product.id)) return;
    searching.add(product.id);
    setAltState('searching');
    try {
      const drafts = await lookup(
        {
          mode: 'alternatives',
          product: { name: product.name, brand: product.brand, kind: product.kind },
          allergens: allergens.map(({ name, aliases }) => ({ name, aliases })),
          exclude: products.filter((p) => norm(p.kind) === norm(product.kind)).map((p) => `${p.brand} ${p.name}`),
        },
        categories,
      );
      const prepared = prepareDrafts(drafts, products, categories);
      await importCatalog(
        [...prepared.products, { ...product, altSearchedAt: Date.now() }],
        prepared.categoriesChanged ? prepared.categories : categories,
      );
      setAltState('idle');
    } catch (e) {
      setAltError((e as Error).message);
      setAltState('error');
      // Remember the attempt so the search doesn't repeat every time the page opens.
      saveProduct({ ...product, altSearchedAt: Date.now() }).catch(() => {});
    } finally {
      searching.delete(product.id);
    }
  }

  // When a product isn't safe and there are few safe ones like it, look online once, automatically.
  useEffect(() => {
    if (product && verdict?.status === 'unsafe' && !product.altSearchedAt && sameKind < 3) void searchAlternatives();
  }, [product?.id, verdict?.status]);

  if (!product || !verdict) {
    return (
      <main className="page">
        <div className="empty">
          <h2>This product isn't in the database</h2>
          <p>It may have been deleted.</p>
          <button type="button" className="btn" onClick={() => go('/')}>Back to products</button>
        </div>
      </main>
    );
  }

  const unsafe = verdict.status === 'unsafe';
  const kindLabel = product.kind ? product.kind.toLowerCase() : 'product';

  return (
    <>
      <header className="bar">
        <button type="button" className="text-btn on-brand" onClick={() => back()}>
          <BackIcon /> Back
        </button>
        <button type="button" className="text-btn on-brand" onClick={() => go(`/product/${product.id}/edit`)}>
          Edit
        </button>
      </header>

      <main className="page product">
        <VerdictBand verdict={verdict} allergenCount={allergens.length} />

        <div className="product-head">
          {product.imageUrl && <img className="product-img" src={product.imageUrl} alt="" />}
          <p className="product-brand">{product.brand}</p>
          <h2 className="product-name">{product.name}</h2>
          <p className="product-meta">
            {product.kind}
            {product.kind && ' in '}
            {categoryName(product.categoryId)}
          </p>
          {product.tags.length > 0 && (
            <ul className="tags">
              {product.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </div>

        {verdict.status === 'unknown' && (
          <button
            type="button"
            className="btn btn-block"
            onClick={() =>
              onLookup(product.barcode ? { mode: 'barcode', barcode: product.barcode } : { mode: 'text', query: `${product.brand} ${product.name}` })
            }
          >
            <GlobeIcon /> Find the ingredients online
          </button>
        )}

        {(unsafe || verdict.status === 'unknown') && (
          <section className="section">
            <h3>{unsafe ? `Safe ${kindLabel} alternatives` : 'Products like this you can use'}</h3>
            {alternatives.length > 0 && (
              <ul className="rows">
                {alternatives.map((a) => (
                  <ProductRow key={a.product.id} product={a.product} verdict={verdictOf(a.product)} note={a.reason} onOpen={() => go(`/product/${a.product.id}`)} />
                ))}
              </ul>
            )}
            {altState === 'searching' ? (
              <p className="alt-status" aria-live="polite">
                <span className="progress small" aria-hidden="true" />
                Searching online for a {kindLabel} without your allergens. This can take up to a minute.
              </p>
            ) : altState === 'error' ? (
              <p className="form-error">{altError}</p>
            ) : (
              unsafe && (
                <>
                  {alternatives.length === 0 && product.altSearchedAt && (
                    <p className="muted">No safe {kindLabel} turned up online yet.</p>
                  )}
                  <button type="button" className="btn btn-quiet btn-block alt-more" onClick={() => void searchAlternatives()}>
                    <GlobeIcon /> {alternatives.length ? 'Find more safe alternatives online' : 'Search online for safe alternatives'}
                  </button>
                </>
              )
            )}
          </section>
        )}

        <section className="section">
          <h3>Ingredients</h3>
          {product.ingredients.length ? (
            <>
              <p className="label-text">
                {product.ingredients.map((ing, i) => (
                  <span key={i}>
                    {verdict.flagged.has(i) ? <mark>{ing}</mark> : ing}
                    {i < product.ingredients.length - 1 ? ', ' : '.'}
                  </span>
                ))}
              </p>
              <SourceNote product={product} />
            </>
          ) : (
            <p className="muted">No ingredient list yet.</p>
          )}
        </section>

        {verdict.status === 'safe' && alternatives.length > 0 && (
          <section className="section">
            <h3>Similar products you can use</h3>
            <ul className="rows">
              {alternatives.map((a) => (
                <ProductRow key={a.product.id} product={a.product} verdict={verdictOf(a.product)} note={a.reason} onOpen={() => go(`/product/${a.product.id}`)} />
              ))}
            </ul>
          </section>
        )}

        {product.barcode && <p className="barcode">Barcode {product.barcode}</p>}
      </main>
    </>
  );
}
