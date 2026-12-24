import { useMemo } from 'react';
import { useStore } from '../data/StoreContext';
import { searchProducts } from '../lib/search';
import { go } from '../lib/router';
import { ProductRow } from '../components/ProductRow';
import { SearchBar } from '../components/SearchBar';

export type Filter = 'all' | 'safe' | 'unsafe';

export interface HomeState {
  query: string;
  category: string;
  filter: Filter;
}

interface Props {
  state: HomeState;
  setState: (s: HomeState) => void;
  onCamera: () => void;
}

export function HomePage({ state, setState, onCamera }: Props) {
  const { products, categories, allergens, verdictOf } = useStore();
  const { query, category, filter } = state;

  const results = useMemo(() => {
    let list = searchProducts(query, products, categories);
    if (category !== 'all') list = list.filter((p) => p.categoryId === category);
    if (filter !== 'all') list = list.filter((p) => verdictOf(p).status === filter);
    if (!query) list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [query, category, filter, products, categories, verdictOf]);

  return (
    <>
      <header className="top">
        <SearchBar value={query} onChange={(q) => setState({ ...state, query: q })} onCamera={onCamera} />
        <div className="chips" role="group" aria-label="Category">
          {[{ id: 'all', name: 'All' }, ...categories].map((c) => (
            <button
              key={c.id}
              type="button"
              className={category === c.id ? 'chip on' : 'chip'}
              aria-pressed={category === c.id}
              onClick={() => setState({ ...state, category: c.id })}
            >
              {c.name}
            </button>
          ))}
        </div>
      </header>

      <main className="page">
        {allergens.length === 0 && (
          <button type="button" className="notice" onClick={() => go('/settings')}>
            <strong>Add the chemicals you react to</strong>
            <span>Products are checked against your list. Open Settings to add them.</span>
          </button>
        )}

        <div className="list-head">
          <p className="count">
            {results.length} {results.length === 1 ? 'product' : 'products'}
          </p>
          <div className="segmented" role="group" aria-label="Show">
            {(['all', 'safe', 'unsafe'] as const).map((f) => (
              <button key={f} type="button" className={filter === f ? 'on' : ''} aria-pressed={filter === f} onClick={() => setState({ ...state, filter: f })}>
                {f === 'all' ? 'All' : f === 'safe' ? 'Safe' : 'Not safe'}
              </button>
            ))}
          </div>
        </div>

        {products.length === 0 ? (
          <div className="empty">
            <h2>No products yet</h2>
            <p>Add a product by scanning its barcode, or load the sample products from Settings to try things out.</p>
            <div className="empty-actions">
              <button type="button" className="btn" onClick={() => go('/new')}>Add a product</button>
              <button type="button" className="btn btn-quiet" onClick={() => go('/settings')}>Open Settings</button>
            </div>
          </div>
        ) : results.length === 0 ? (
          <div className="empty">
            <h2>Nothing matches{query ? ` “${query}”` : ''}</h2>
            <p>Try another word, a different category, or add this product yourself.</p>
            <div className="empty-actions">
              <button type="button" className="btn" onClick={() => go('/new')}>Add a product</button>
            </div>
          </div>
        ) : (
          <ul className="rows">
            {results.map((p) => (
              <ProductRow key={p.id} product={p} verdict={verdictOf(p)} note={p.kind} onOpen={() => go(`/product/${p.id}`)} />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
