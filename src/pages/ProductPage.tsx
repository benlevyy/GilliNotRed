import { useStore } from '../data/StoreContext';
import { findAlternatives } from '../lib/alternatives';
import { back, go } from '../lib/router';
import { ProductRow } from '../components/ProductRow';
import { BackIcon } from '../components/Icons';
import type { Verdict } from '../types';

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function VerdictBand({ verdict, allergenCount }: { verdict: Verdict; allergenCount: number }) {
  const copy = {
    safe: ['Safe for you', `None of your ${allergenCount} allergens are on the label.`],
    unsafe: ['Not for you', `Contains ${joinNames(verdict.matches.map((m) => m.allergen.name))}.`],
    unknown: ['Ingredients missing', 'Add the ingredient list to check this product.'],
    unchecked: ['Not checked yet', 'Add your allergens in Settings to check products.'],
  }[verdict.status];
  return (
    <section className={`verdict verdict-${verdict.status}`} aria-live="polite">
      <h1>{copy[0]}</h1>
      <p>{copy[1]}</p>
    </section>
  );
}

export function ProductPage({ id }: { id: string }) {
  const { products, allergens, verdictOf, categoryName } = useStore();
  const product = products.find((p) => p.id === id);

  if (!product) {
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

  const verdict = verdictOf(product);
  const alternatives = findAlternatives(product, products, verdictOf);
  const unsafe = verdict.status === 'unsafe';

  return (
    <>
      <header className="top bar">
        <button type="button" className="text-btn" onClick={() => back()}>
          <BackIcon /> Back
        </button>
        <button type="button" className="text-btn" onClick={() => go(`/product/${product.id}/edit`)}>
          Edit
        </button>
      </header>

      <main className="page product">
        <VerdictBand verdict={verdict} allergenCount={allergens.length} />

        <div className="product-head">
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

        {(unsafe || verdict.status === 'unknown') && (
          <section className="section">
            <h3>{unsafe ? 'Safe alternatives' : 'Products like this you can use'}</h3>
            {alternatives.length ? (
              <ul className="rows">
                {alternatives.map((a) => (
                  <ProductRow key={a.product.id} product={a.product} verdict={verdictOf(a.product)} note={a.reason} onOpen={() => go(`/product/${a.product.id}`)} />
                ))}
              </ul>
            ) : (
              <p className="muted">
                No safe {product.kind ? product.kind.toLowerCase() : 'product'} in the database yet.{' '}
                <button type="button" className="link" onClick={() => go('/new')}>Add one</button>
              </p>
            )}
          </section>
        )}

        <section className="section">
          <h3>Ingredients</h3>
          {product.ingredients.length ? (
            <p className="label-text">
              {product.ingredients.map((ing, i) => (
                <span key={i}>
                  {verdict.flagged.has(i) ? <mark>{ing}</mark> : ing}
                  {i < product.ingredients.length - 1 ? ', ' : '.'}
                </span>
              ))}
            </p>
          ) : (
            <p className="muted">
              No ingredient list yet.{' '}
              <button type="button" className="link" onClick={() => go(`/product/${product.id}/edit`)}>Add ingredients</button>
            </p>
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
